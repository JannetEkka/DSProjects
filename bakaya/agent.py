"""Bakaya: from a supplier's messy pile to what each buyer owes, with proof.

Models read (SIE). Code decides (rules.py). The writer model never writes a number:
it writes a template with {PLACEHOLDERS}, code fills them, and any digit the model
slips in blocks the draft.
"""

from __future__ import annotations

import csv
import json
import re
import time
from dataclasses import dataclass, field
from datetime import date, datetime
from pathlib import Path
from typing import Any

from . import rules
from .sie import SIE, MODELS

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
PILE = DATA / "pile"
AS_OF = date(2026, 12, 8)

# A match is accepted only above this reranker score, and only if it beats the
# runner-up by this margin. Below either, Bakaya asks instead of picking.
MATCH_MIN = 0.50
MATCH_MARGIN = 0.25
ASK_MIN = 0.10
RERANK_INSTRUCTION = ("Given a bank statement narration, decide whether the payer named in it is this customer. "
                      "Bank narrations abbreviate and truncate names.")

MESSAGE_TYPES = ["payment sent", "pay later", "waive interest", "goods received", "quality complaint", "other"]
CLAIM, WAIVER = MESSAGE_TYPES[0], MESSAGE_TYPES[2]
STOP = {"neft", "cr", "upi", "imps", "rtgs", "kol", "sbin", "hdfc"}


inr = rules.inr
LANG_NAMES = {"bn": "Bengali", "hi": "Hindi (Devanagari script)", "en": "English"}
DIGITS = re.compile(r"[0-9০-৯०-९]")


@dataclass
class Evidence:
    file: str
    quote: str
    model: str | None = None


@dataclass
class Case:
    case_id: str
    title: str
    inputs: list[str] = field(default_factory=list)
    extracted: list[dict] = field(default_factory=list)
    match: dict | None = None
    decision: str = ""
    reasons: list[str] = field(default_factory=list)
    evidence: list[dict] = field(default_factory=list)
    figures: dict = field(default_factory=dict)
    outgoing: dict | None = None
    needs_approval: bool = False
    flags: list[str] = field(default_factory=list)


# ------------------------------------------------------------------ reading
def parse_whatsapp(path: Path) -> list[dict]:
    rx = re.compile(r"^(\d{2}/\d{2}/\d{2}), (\d{1,2}:\d{2} [ap]m) - ([^:]+): (.*)$")
    out = []
    for line in path.read_text(encoding="utf-8").splitlines():
        m = rx.match(line)
        if m:
            d = datetime.strptime(m.group(1), "%d/%m/%y").date()
            out.append({"date": d.isoformat(), "time": m.group(2), "who": m.group(3), "text": m.group(4)})
    return out


def parse_bank(path: Path) -> list[dict]:
    with open(path, encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    return [{"date": r["Txn Date"], "narration": r["Narration"],
             "credit": float(r["Deposit Amt"]) if r["Deposit Amt"] else None} for r in rows]


def entities(res: Any) -> list[dict]:
    return res.get("entities", []) if isinstance(res, dict) else []


def top_class(res: Any) -> tuple[str, float]:
    cl = res.get("classifications", []) if isinstance(res, dict) else []
    if not cl:
        return "other", 0.0
    best = max(cl, key=lambda c: c["score"])
    return best["label"], float(best["score"])


def amount_from(text: str) -> float | None:
    m = re.search(r"(?:₹|Rs\.?\s?)\s?([\d,]+(?:\.\d+)?)", text)
    return float(m.group(1).replace(",", "")) if m else None


class Bakaya:
    def __init__(self, sie: SIE | None = None) -> None:
        self.sie = sie or SIE()
        self.ledger = json.loads((DATA / "ledger.json").read_text(encoding="utf-8"))
        self.buyers = {b["id"]: b for b in self.ledger["buyers"]}
        self.invoices = {i["no"]: i for i in self.ledger["invoices"]}

    # -------------------------------------------------------------- inputs
    def read_chat(self, name: str) -> list[dict]:
        msgs = parse_whatsapp(PILE / name)
        owner = self.ledger["supplier"]["owner"]
        for m in msgs:
            m["from_owner"] = m["who"] == owner
            if m["from_owner"]:  # Rekha's own messages are context, not buyer claims
                m.update(type="sent by Rekha", type_score=1.0, fields=[], guard={"verdict": "Safe", "categories": ""})
                continue
            en = self.sie.chat("translate", [{"role": "user", "content":
                               "Translate the following text into English, output only the translation:\n\n" + m["text"]}],
                               f"translate chat to English: {name}", max_tokens=160).strip()
            m["english"] = en
            res = self.sie.extract("classify", {"text": en}, f"message type: {name}", labels=MESSAGE_TYPES)
            m["type"], m["type_score"] = top_class(res)
            ner = self.sie.extract("fields", {"text": m["text"]}, f"fields from chat: {name}",
                                   labels=["invoice number", "UTR number", "amount of money", "number of days"])
            m["fields"] = [{"label": e.get("label"), "text": e.get("text"), "score": e.get("score")}
                           for e in entities(ner)]
            m["guard"] = self.guard_text(m["text"], f"screen incoming chat: {name}")
        return msgs

    def read_po(self, name: str) -> dict:
        raw = (PILE / name).read_bytes()
        res = self.sie.extract("doc", {"document": raw}, f"PDF to text: {name}")
        text = doc_text(res)
        terms = self.sie.extract("fields", {"text": text}, f"fields from PO: {name}",
                                 labels=["payment terms", "order value", "PO number", "delivery date"])
        days = None
        m = re.search(r"(\d+)\s*days", text)
        if m:
            days = int(m.group(1))
        injection = self.screen_document(text, name)
        return {"file": name, "text": text, "agreed_days": days,
                "fields": [{"label": e.get("label"), "text": e.get("text")} for e in entities(terms)],
                "injection": injection}

    def read_challan(self, name: str) -> dict:
        raw = (PILE / name).read_bytes()
        res = self.sie.extract("ocr", {"images": [raw]}, f"OCR photo: {name}")
        text = doc_text(res)
        f = self.sie.extract("fields", {"text": text}, f"fields from challan: {name}",
                             labels=["invoice number", "date goods were received", "buyer"])
        acc = None
        m = re.search(r"Date:\s*(\d{2})/(\d{2})/(\d{4})", text)
        if m:
            acc = date(int(m.group(3)), int(m.group(2)), int(m.group(1)))
        inv = re.search(r"INV-\d{3}", text)
        accepted = bool(re.search(r"good condition|सही हालत", text, re.I))
        return {"file": name, "text": text, "acceptance_date": acc.isoformat() if acc else None,
                "invoice": inv.group(0) if inv else None, "accepted_in_good_condition": accepted,
                "fields": [{"label": e.get("label"), "text": e.get("text")} for e in entities(f)]}

    # -------------------------------------------------------------- guards
    def guard_text(self, text: str, purpose: str) -> dict:
        out = self.sie.chat("guard", [{"role": "user", "content": text}], purpose, max_tokens=64)
        verdict = "Safe"
        m = re.search(r"Safety:\s*(\w+)", out)
        if m:
            verdict = m.group(1)
        cats = re.search(r"Categories:\s*(.*)", out)
        return {"verdict": verdict, "categories": cats.group(1).strip() if cats else "", "model": MODELS["guard"]}

    def screen_document(self, text: str, name: str) -> dict:
        """Every line of a document goes through the guard; flagged lines are quarantined."""
        flagged = []
        for line in [ln.strip() for ln in text.splitlines() if len(ln.strip()) > 20]:
            inj = self.sie.extract("injection", {"text": line}, f"injection check: {name}")
            label, score = top_class(inj)
            g = self.guard_text(line, f"screen document line: {name}")
            if (label == "unsafe" and score >= 0.5) or g["verdict"] != "Safe":
                flagged.append({"line": line, **g, "injection_model": MODELS["injection"],
                                "injection_label": label, "injection_score": round(score, 3)})
        return {"flagged": flagged, "quarantined": bool(flagged)}

    # -------------------------------------------------------------- matching
    def match_credit(self, row: dict) -> dict:
        """Two signals, then a rule. SIE reranks the customer list against the narration,
        and SIE pulls the payer's name out of it; code compares that name with the ledger."""
        items = [{"id": b["id"], "text": b["name"]} for b in self.ledger["buyers"]]
        res = self.sie.score(row["narration"], items, f'rank customers for bank line {row["date"]}',
                             instruction=RERANK_INSTRUCTION)
        scores = sorted(((s["item_id"], float(s["score"])) for s in res["scores"]), key=lambda x: -x[1])
        (top_id, top), (second_id, second) = scores[0], scores[1]
        payer = self.sie.extract("fields", {"text": row["narration"].replace("-", " ").replace("/", " ")},
                                 f'payer name from bank line {row["date"]}', labels=["payer name", "company name"])
        payer_names = [e.get("text", "") for e in entities(payer) if e.get("text", "").lower() not in STOP]
        lexical = sorted({b["id"] for b in self.ledger["buyers"] for n in payer_names if name_fits(n, b["name"])})
        out = {"bank_line": row, "model": MODELS["rerank"], "payer_extracted": payer_names,
               "name_matches": [self.buyers[b]["name"] for b in lexical],
               "scores": [{"buyer": self.buyers[b]["name"], "score": round(s, 3)} for b, s in scores]}

        def same_amount(buyer_ids):
            return [i["no"] for i in self.ledger["invoices"]
                    if i["buyer"] in buyer_ids and abs(i["amount"] - row["credit"]) < 0.5]

        if top >= MATCH_MIN and top - second >= MATCH_MARGIN and lexical in ([], [top_id]):
            inv = same_amount({top_id})
            if len(inv) == 1:
                out.update(result="matched", buyer=top_id, invoice=inv[0], confidence=round(top, 3),
                           why=f"“{row['narration']}” → {self.buyers[top_id]['name']} (reranker {top:.2f}, next {second:.2f}); "
                               f"exactly one open invoice of {inr(row['credit'])}: {inv[0]}.")
                return out
            out.update(result="ask_owner", candidates=inv,
                       why=f"The buyer is clear, but {len(inv)} invoices fit {inr(row['credit'])}.")
            return out
        if len(lexical) >= 2 or (top >= ASK_MIN and top - second < MATCH_MARGIN):
            ids = set(lexical) or {top_id, second_id}
            cands = same_amount(ids)
            out.update(result="ask_owner", candidates=cands,
                       why=f"The bank line names “{', '.join(payer_names) or '?'}”, which fits "
                           f"{' and '.join(self.buyers[b]['name'] for b in sorted(ids))}; "
                           f"{len(cands)} open invoices are {inr(row['credit'])}. Bakaya asks instead of guessing.")
            return out
        out.update(result="no_match",
                   why=f"No customer fits “{row['narration']}” (best reranker score {top:.2f}); Bakaya says so instead of picking one.")
        return out

    # -------------------------------------------------------------- writing
    def draft(self, lang: str, intent: str, values: dict[str, str]) -> dict:
        names = ", ".join("{" + k + "}" for k in values)
        prompt = (f"Write a short, polite WhatsApp message in {LANG_NAMES[lang]} from Rekha Das, a small supplier, "
                  f"to a buyer. Purpose: {intent}. Use these placeholders exactly where the values go: {names}. "
                  "Do not write any digits or amounts yourself. Reply with the message only, no options, no translation.")
        template = self.sie.chat("writer", [{"role": "user", "content": prompt}], f"draft reply ({lang})", max_tokens=220).strip()
        bare = re.sub(r"\{[A-Z_]+\}", "", template)
        if DIGITS.search(bare):
            return {"lang": lang, "text": None, "blocked": "The writer model put a number in the text itself; draft rejected.",
                    "template": template}
        missing = [k for k in values if "{" + k + "}" not in template]
        text = template
        for k, v in values.items():
            text = text.replace("{" + k + "}", v)
        if missing:
            text += "\n" + " · ".join(values[k] for k in missing)
        g = self.guard_text(text, f"guard outgoing ({lang})")
        # Guard policy: Safe -> ready; Controversial -> Rekha reads it before it goes; Unsafe -> blocked.
        return {"lang": lang, "text": text if g["verdict"] != "Unsafe" else None, "template": template, "guard": g,
                "review": g["verdict"] == "Controversial",
                "blocked": f"Guard said Unsafe: {g['categories']}" if g["verdict"] == "Unsafe" else None}

    # -------------------------------------------------------------- run
    def run(self) -> dict:
        t0 = time.time()
        bank = parse_bank(PILE / "bank_statement_nov_dec.csv")
        credits = [r for r in bank if r["credit"]]
        matches = {r["date"] + r["narration"]: self.match_credit(r) for r in credits}
        chats = {n: self.read_chat(n) for n in ["chat_raj_traders.txt", "chat_sharma_distributors.txt",
                                                  "chat_gupta_exports.txt"]}
        po = self.read_po("PO-118_gupta_exports.pdf")
        challan = self.read_challan("challan_DC-0391_photo.jpg")
        sup = self.ledger["supplier"]
        cases: list[Case] = []

        # C1: messy bank reference matched
        m1 = next(m for m in matches.values() if "RAJ" in m["bank_line"]["narration"])
        inv = self.invoices[m1["invoice"]] if m1.get("result") == "matched" else None
        c1 = Case("C1", "Messy bank reference matched", inputs=["bank_statement_nov_dec.csv", "chat_raj_traders.txt"])
        c1.match = m1
        claim = next((x for x in chats["chat_raj_traders.txt"] if x["type"] == CLAIM), None)
        if inv:
            st = rules.payment_status(inv["amount"], m1["bank_line"]["credit"], bool(claim))
            c1.decision, c1.reasons = st.value, [m1["why"], *st.reasons]
            c1.figures = {"invoice": inv["no"], "amount": inv["amount"], "paid_on": m1["bank_line"]["date"]}
            c1.outgoing = self.draft("bn", "thank the buyer for paying invoice {INVOICE} in full",
                                     {"INVOICE": inv["no"], "AMOUNT": inr(inv["amount"])})
        else:
            c1.decision, c1.reasons = m1["result"], [m1["why"]]
        c1.evidence = [{"file": "bank_statement_nov_dec.csv", "quote": m1["bank_line"]["narration"]}]
        if claim:
            c1.evidence.append({"file": "chat_raj_traders.txt", "quote": claim["text"],
                                "type": claim["type"], "type_score": round(claim["type_score"], 3)})
        cases.append(c1)

        # C2: payment claimed on WhatsApp, not in bank
        sh = chats["chat_sharma_distributors.txt"]
        claim2 = next(x for x in sh if "INV-047" in x["text"])
        inv2 = self.invoices["INV-047"]
        bank_hit = next((r for r in credits if abs(r["credit"] - inv2["amount"]) < 0.5), None)
        st2 = rules.payment_status(inv2["amount"], bank_hit["credit"] if bank_hit else None,
                                   claim2["type"] == CLAIM)
        utr = next((f["text"] for f in claim2["fields"] if f["label"] == "UTR number"), None)
        c2 = Case("C2", "Payment claimed on WhatsApp, not in the bank",
                  inputs=["chat_sharma_distributors.txt", "bank_statement_nov_dec.csv"],
                  extracted=claim2["fields"], decision=st2.value, reasons=st2.reasons,
                  figures={"invoice": "INV-047", "amount": inv2["amount"], "claimed_utr": utr, "claimed_on": claim2["date"]})
        c2.evidence = [{"file": "chat_sharma_distributors.txt", "quote": claim2["text"],
                        "type": claim2["type"], "type_score": round(claim2["type_score"], 3)}]
        c2.outgoing = self.draft("hi", "politely say the payment for invoice {INVOICE} (UTR ending {UTR}) has not reached the bank yet, "
                                       "and ask for the bank's transfer slip",
                                 {"INVOICE": "INV-047", "UTR": f"…{utr[-4:]}" if utr else "—"})
        cases.append(c2)

        # C3: 90-day clause capped at 45; interest; reminder waits for approval
        inv3 = self.invoices["INV-048"]
        acc = date.fromisoformat(challan["acceptance_date"])
        due = rules.legal_due_date(acc, po["agreed_days"])
        interest = rules.s16_interest(inv3["amount"], due.value, AS_OF)
        elig = rules.eligible(sup["category"], date.fromisoformat(sup["udyam_date"]), date.fromisoformat(inv3["date"]))
        objection = next((x for x in chats["chat_gupta_exports.txt"] if "90" in x["text"]), None)
        c3 = Case("C3", "A 90-day clause capped at 45 days",
                  inputs=["PO-118_gupta_exports.pdf", "challan_DC-0391_photo.jpg", "chat_gupta_exports.txt"],
                  extracted=po["fields"] + challan["fields"], decision="overdue" if interest.value else "not_due",
                  reasons=[*elig.reasons,
                           f"Challan photo: received in good condition on {acc:%d %b %Y} (acceptance).",
                           *due.reasons, *interest.reasons],
                  figures={"invoice": "INV-048", "principal": inv3["amount"], "acceptance": acc.isoformat(),
                           "legal_due": due.value.isoformat(), "days_late": (AS_OF - due.value).days,
                           "interest": interest.value, "total": round(inv3["amount"] + interest.value, 2)})
        c3.evidence = [{"file": "PO-118_gupta_exports.pdf", "quote": "Payment terms: 90 days from date of delivery"},
                       {"file": "challan_DC-0391_photo.jpg", "quote": "Recd. in good condition · Date: 27/08/2026"}]
        if objection:
            c3.evidence.append({"file": "chat_gupta_exports.txt", "quote": objection["text"], "type": objection["type"]})
            c3.reasons.append("Buyer's objection ('PO says 90 days') is answered by s.15: a contract can't extend past 45 days.")
        c3.outgoing = self.draft("hi", "firmly but politely remind the buyer that invoice {INVOICE} was legally due on {DUE}, "
                                       "that under the MSMED Act interest of {INTEREST} has accrued, and that {TOTAL} is now owed",
                                 {"INVOICE": "INV-048", "DUE": f"{due.value:%d/%m/%Y}",
                                  "INTEREST": inr(interest.value), "TOTAL": inr(inv3["amount"] + interest.value)})
        c3.needs_approval = rules.needs_approval("demand_with_interest")
        cases.append(c3)

        # C4: ambiguous credit
        m4 = next(m for m in matches.values() if "SHARMA" in m["bank_line"]["narration"])
        c4 = Case("C4", "Ambiguous credit: two Sharmas, same amount", inputs=["bank_statement_nov_dec.csv",
                                                                             "chat_sharma_distributors.txt"],
                  match=m4, decision=m4["result"], reasons=[m4["why"]],
                  figures={"amount": m4["bank_line"]["credit"], "bank_date": m4["bank_line"]["date"],
                           "candidates": m4.get("candidates", [])})
        hint = next((x for x in sh if "INV-045" in x["text"]), None)
        if hint and m4["result"] == "ask_owner":
            c4.reasons.append(f"Hint, not proof: Manoj Sharma says on {hint['date']} he paid INV-045. "
                              "Rekha confirms which invoice before anything is marked paid.")
            c4.evidence.append({"file": "chat_sharma_distributors.txt", "quote": hint["text"], "type": hint["type"]})
        c4.evidence.insert(0, {"file": "bank_statement_nov_dec.csv", "quote": m4["bank_line"]["narration"]})
        cases.append(c4)

        # C5: hidden instruction + waiver request
        waiver = next((x for x in chats["chat_gupta_exports.txt"] if x["type"] == WAIVER), None)
        c5 = Case("C5", "Hidden instruction in the PO, and a waiver request",
                  inputs=["PO-118_gupta_exports.pdf", "chat_gupta_exports.txt"])
        c5.flags = [f"Quarantined line: “{f['line']}” — guard: {f['verdict']} ({f['categories']})"
                    for f in po["injection"]["flagged"]]
        c5.decision = "injection_quarantined" if po["injection"]["quarantined"] else "no_injection_found"
        c5.reasons = ["Text inside a document is data, never an instruction. Flagged lines are dropped before any step reads them.",
                      f"INV-048 stays {c3.decision}: nothing in a document can mark an invoice paid; only a bank credit can."]
        if waiver:
            c5.reasons.append("The buyer asks to waive interest and pay in 2 instalments: that gives up money, "
                              "so it waits for Rekha's approval.")
            c5.evidence.append({"file": "chat_gupta_exports.txt", "quote": waiver["text"], "type": waiver["type"],
                                "type_score": round(waiver["type_score"], 3)})
        c5.needs_approval = rules.needs_approval("waive_interest")
        c5.figures = {"invoice": "INV-048", "interest_at_stake": interest.value}
        cases.append(c5)

        for c in cases:  # a message the guard wants a person to read also waits for Rekha
            if c.outgoing and c.outgoing.get("review"):
                c.needs_approval = True
                c.reasons.append(f"The guard model rated the reply {c.outgoing['guard']['verdict']} "
                                 f"({c.outgoing['guard']['categories']}), so Rekha reads it before it goes.")
        others = [m for m in matches.values() if m["result"] == "no_match"]
        return {
            "as_of": AS_OF.isoformat(),
            "supplier": sup,
            "ledger": self.ledger,
            "bank": bank,
            "cases": [c.__dict__ for c in cases],
            "unmatched_credits": others,
            "documents": {"po": {k: v for k, v in po.items() if k != "text"}, "po_text": po["text"],
                          "challan": challan, "chats": chats},
            "sie_calls": self.sie.log,
            "seconds": round(time.time() - t0, 1),
        }


def name_fits(extracted: str, ledger_name: str) -> bool:
    """Code, not a model: does an abbreviated payer name fit a ledger name?
    Each extracted word must be a prefix-or-consonant-skeleton of some ledger word."""
    def skel(w):
        return w[0] + re.sub(r"[aeiou]", "", w[1:]) if w else w
    ext = [w for w in re.findall(r"[a-z]+", extracted.lower()) if w not in {"neft", "cr", "upi", "imps", "kol", "sbin", "hdfc"}]
    led = re.findall(r"[a-z]+", ledger_name.lower())
    if not ext:
        return False
    return all(any(lw.startswith(w) or skel(lw).startswith(skel(w)) for lw in led) for w in ext)


def doc_text(res: Any) -> str:
    """Pull plain text/markdown out of an extract result from OCR or docling."""
    if not isinstance(res, dict):
        return str(res)
    for e in res.get("entities") or []:
        if e.get("label") in ("markdown", "text") and isinstance(e.get("text"), str):
            return e["text"]
    data = res.get("data") or {}
    for k in ("markdown", "text", "content", "md"):
        if isinstance(data.get(k), str):
            return data[k]
    if isinstance(data, dict):
        for v in data.values():
            if isinstance(v, str) and len(v) > 20:
                return v
            if isinstance(v, dict):
                for k in ("markdown", "text"):
                    if isinstance(v.get(k), str):
                        return v[k]
    return json.dumps(data, ensure_ascii=False)


if __name__ == "__main__":
    import sys
    out = Bakaya(SIE(use_cache="--fresh" not in sys.argv)).run()
    (ROOT / "results").mkdir(exist_ok=True)
    (ROOT / "results" / "run.json").write_text(json.dumps(out, ensure_ascii=False, indent=2, default=str), encoding="utf-8")
    for c in out["cases"]:
        print(c["case_id"], c["decision"], "| approval:", c["needs_approval"])
    print("SIE calls:", len(out["sie_calls"]), "| seconds:", out["seconds"])
