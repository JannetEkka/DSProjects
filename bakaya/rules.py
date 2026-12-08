"""MSMED Act rules, in plain code. No model ever decides a date or an amount.

Our reading of the Micro, Small and Medium Enterprises Development Act, 2006:
- s.15: the buyer pays on or before the agreed date, and the agreed period can never
  exceed 45 days from the day of acceptance. With no written agreement, 15 days.
- s.16: if the buyer doesn't, compound interest with monthly rests at three times the
  bank rate notified by the RBI is owed.
- s.2(b) explanation: if the buyer raises no written objection within 15 days of
  delivery, the goods count as accepted on the day of delivery.
- Only micro and small enterprises registered (Udyam) before the invoice can use this.

Interest here runs from the day after the legal due date (a conservative reading;
see README). Every function returns its reasons so the UI can show why.
"""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from datetime import date, timedelta
from pathlib import Path

LEGAL_CAP_DAYS = 45
NO_AGREEMENT_DAYS = 15

RATES_FILE = Path(__file__).resolve().parent / "bank_rate.json"


def inr(x: float) -> str:
    """Indian digit grouping: 184000 -> ₹1,84,000."""
    neg, x = x < 0, abs(round(x))
    s = str(int(x))
    head, tail = s[:-3], s[-3:]
    while len(head) > 2:
        tail = head[-2:] + "," + tail
        head = head[:-2]
    out = (head + "," + tail) if head else tail
    return ("-₹" if neg else "₹") + out


@dataclass
class Decision:
    value: object
    reasons: list[str] = field(default_factory=list)


def bank_rate_on(day: date) -> tuple[float, str]:
    """RBI Bank Rate in force on `day`, with its source line."""
    table = json.loads(RATES_FILE.read_text())
    best = None
    for row in table["rates"]:
        if date.fromisoformat(row["from"]) <= day:
            if best is None or row["from"] > best["from"]:
                best = row
    if best is None:
        raise ValueError(f"no bank rate on file for {day}")
    return best["rate_pct"], best["source"]


def legal_due_date(acceptance: date, agreed_days: int | None) -> Decision:
    """s.15: the agreed period, capped at 45 days; 15 days when nothing is written."""
    if agreed_days is None:
        due = acceptance + timedelta(days=NO_AGREEMENT_DAYS)
        return Decision(due, [f"No written credit period, so s.15 gives {NO_AGREEMENT_DAYS} days "
                              f"from acceptance on {acceptance:%d %b %Y}: due {due:%d %b %Y}."])
    if agreed_days > LEGAL_CAP_DAYS:
        due = acceptance + timedelta(days=LEGAL_CAP_DAYS)
        claimed = acceptance + timedelta(days=agreed_days)
        return Decision(due, [
            f"The PO says {agreed_days} days (would be {claimed:%d %b %Y}).",
            f"s.15 caps any agreed period at {LEGAL_CAP_DAYS} days from acceptance on "
            f"{acceptance:%d %b %Y}, so the legal due date is {due:%d %b %Y}.",
        ])
    due = acceptance + timedelta(days=agreed_days)
    return Decision(due, [f"Agreed {agreed_days} days from acceptance on {acceptance:%d %b %Y}: due {due:%d %b %Y}."])


def s16_interest(principal: float, due: date, as_of: date) -> Decision:
    """Compound interest, monthly rests, at 3x the RBI bank rate in force on the due date."""
    if as_of <= due:
        return Decision(0.0, [f"Not late yet: legal due date {due:%d %b %Y}."])
    rate_pct, source = bank_rate_on(due)
    annual = 3 * rate_pct / 100
    monthly = annual / 12
    days_late = (as_of - due).days
    full_months, extra_days = divmod(days_late, 30)
    amount = principal * (1 + monthly) ** full_months
    amount *= 1 + monthly * extra_days / 30
    interest = round(amount - principal, 2)
    return Decision(interest, [
        f"{days_late} days past the legal due date.",
        f"s.16: 3 × bank rate {rate_pct:.2f}% = {annual * 100:.2f}% a year, compounded monthly ({source}).",
        f"Interest to {as_of:%d %b %Y}: {inr(interest)} on {inr(principal)}.",
    ])


def payment_status(invoice_amount: float, bank_credit: float | None, claimed_in_chat: bool) -> Decision:
    """Paid only when the bank shows it. A claim in a chat is not money."""
    if bank_credit is not None and abs(bank_credit - invoice_amount) < 0.5:
        return Decision("paid", ["A bank credit of the exact amount is matched to this invoice."])
    if bank_credit is not None and bank_credit < invoice_amount:
        return Decision("part_paid", [f"Bank shows {inr(bank_credit)} of {inr(invoice_amount)}."])
    if claimed_in_chat:
        return Decision("claimed_not_received", [
            "The buyer says it's paid, but no matching credit is in the bank statement.",
            "Bakaya marks an invoice paid only when the bank shows the money.",
        ])
    return Decision("unpaid", ["No matching bank credit."])


def eligible(category: str, udyam_date: date, invoice_date: date) -> Decision:
    if category not in ("micro", "small"):
        return Decision(False, [f"A {category} enterprise can't use the s.18 route."])
    if udyam_date > invoice_date:
        return Decision(False, ["Udyam registration came after the invoice."])
    return Decision(True, [f"{category.title()} enterprise, Udyam registered {udyam_date:%d %b %Y}, before the invoice."])


# Actions that commit or give up money always wait for the owner.
MONEY_ACTIONS = {"demand_with_interest", "waive_interest", "instalment_plan", "settle", "claim_filing"}


def needs_approval(action: str) -> bool:
    return action in MONEY_ACTIONS
