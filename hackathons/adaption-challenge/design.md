# Design brief: Adaptive Intelligence Challenge (Adaption × HackCulture)

**Status:** discussion session started 2026-12-04. Not signed off. No build code until Jannet signs section 9.

## 0. The hackathon, in one screen

- **Event:** Adaptive Intelligence Challenge, run by Adaption (organiser) with HackCulture. Page text pasted by Jannet on 12-04 (the page needs her sign-in).
- **Eligibility:** open globally, aimed at working professionals. The page shows "You're eligible" for Jannet. **Solo only.**
- **Dates (IST):** registration Nov 19 → Dec 17, 23:59. **Submission window Dec 10, 18:00 → Dec 17, 23:59**; a submission can't be changed once sent. Judging Dec 18–19. Top 10 with their scores Dec 19. Winners Dec 21. AMA 2 on Dec 16, 18:00 (AMA 1 on Dec 3 is past).
- **What the rules force:**
  - Build a custom model on Adaption end to end: **Adaptive Data** (Forge, Blueprint, Expand, or Invent a Dataset) → **AutoScientist** → **Visualize** → export.
  - **Open weights on both Hugging Face and Kaggle**, with a model card, documentation and enough detail to reproduce the results.
  - Submit on HackCulture: idea description, Kaggle and HF links, project repo, supporting files.
  - Original work made for this hackathon. Signing up on Adaption "through the link shared after registration" is mandatory (see 6, open question 1).
- **How it's judged** (rules, section 4; no weights given):
  1. Measurable performance improvement over baseline
  2. Quality and originality of the adapted training dataset
  3. Real-world applicability and impact
  4. Technical implementation and use of Adaptive Data, AutoScientist and Visualize
  5. Open release quality (model card, documentation, reproducibility) and submission on Kaggle and Hugging Face
- **Money:** no fee. Adaption gives 1,000 + 250 credits at sign-up; no card asked so far. Our existing Adaption account already holds 1,500 credits from Catalyst ([../credits.md](../credits.md)). "No additional credits will be provided." If Adaption ever asks for a card, stop and add a row to [../cards.md](../cards.md) first.

### 0a. Every point on the table

| Source (quote it) | Points or prize | What it takes from us | Taking it? | If not, why (Jannet decides) |
|---|---|---|---|---|
| "Winner ₹1,50,000 cash … 1st Runner Up ₹1,00,000 … 2nd Runner Up ₹50,000" | ₹3L cash, top 3 | the full submission, judged on the five criteria | yes | |
| "Winner ₹1,50,000 credits" (and ₹1L, ₹50K) | Adaption credits, top 3 | same submission | yes | |
| Criterion 1: "Measurable performance improvement over baseline" | score | the same held-out test run on the base model and ours, with a metric code can check (section 2) | yes | |
| Criterion 2: "Quality and originality of the adapted training dataset" | score | a dataset nobody has published, released on HF and Kaggle with its own card | yes | |
| Criterion 4: "use of Adaptive Data, AutoScientist **and Visualize**" | score | use all three, plus Forge/Blueprint/Expand where they fit, and show each one in the README with screenshots | yes | |
| Criterion 5: "submission on Kaggle and Hugging Face" | score | model and dataset on both, model card, a Kaggle notebook that reproduces the test numbers | yes | |
| "Weekly Challenge Goodies, 3 winners … top Adaption credit usage plus a LinkedIn post. Winners are announced on Saturdays" | goodies × 3 weeks | spend credits on real runs (not waste) and one LinkedIn post a week from Jannet | yes, weeks 2 and 3 at least (week 1 ends Sat Dec 5) | |
| "bonus credits for social media posts" | extra credits | posts by Jannet; the LinkedIn posts above count | yes | |
| "AMA Session 2, Dec 16, 18:00" | answers, visibility | Jannet attends and asks our open questions | yes | |
| Top 10 "evaluation scores made available" (Dec 19) | feedback | nothing | — | |

Rules we'd break by default: none found. The one risk is the mandatory sign-up link (open question 1).

### 0b. Where the field is

- No tracks: one theme, "Build, Customize & Release Your Model".
- An earlier Adaption "AutoScientist Challenge" left community models on HF. None of them reports a held-out number of its own; the ones that report anything quote Adaption's win rate (e.g. 72% on chartsense) or Adaption's dataset-quality score. [toolcaller](https://huggingface.co/pandeyankit84/autoscientist-toolcaller) says "weights pending". [finpath](https://huggingface.co/doraking/finpath-autoscientist-model) reports no numbers. [chartsense](https://huggingface.co/Avinaash/adaption_chartsense_sft): 72% win rate vs base. Official winners not found. **So a held-out metric checked by code, not a judge, is how we stand out on criterion 1.**

## What we know about Adaption (docs read 12-04)

- **Base models** ([supported models](https://docs.adaptionlabs.ai/autoscientist/supported-models/)): SFT and DPO on all. Full fine-tune on Gemma 3 4B, Llama 3.2 3B, Gemma 4 31B, Llama 3.3 70B, Mixtral 8x7B; LoRA only on the rest (Qwen 3.5 0.8B, Mistral 7B, gpt-oss 20B/120B, Nemotron, Qwen 3.5 122B, Qwen 3.6 35B, Llama 4 Scout).
- **Minimum 1,000 rows for SFT**, 12,000 for DPO; 20,000 is a "recommended quality target".
- **AutoScientist's own metric is a win rate against the base model** on evaluations derived from our dataset. The docs don't say who judges or how big the eval set is.
- **Invent a Dataset:** free plan up to 5,000 rows per request. **Expand:** translate and localise into 242 languages (those rows don't count toward the invent limit). **Forge:** PDFs, scans, spreadsheets, decks → rows. **Blueprint:** tone, length, safety categories and a system prompt applied to every row.
- **Visualize:** not in the public docs yet. Find it in the app.
- **Export:** the best checkpoint as a LoRA adapter (`adapter_model.safetensors` etc.). The slides say push to HF or Kaggle; the docs say upload by hand.
- **API:** Python SDK (`pip install adaption`, key in `ADAPTION_API_KEY`), web app, and an MCP server. `estimate=True` returns credits and time before a run.
- **Unknown:** what a run costs in credits. Check with `estimate=True` before every job.

## 1. The idea

**Picked by Jannet, 12-07:** a small open model that turns a Hindi or English sentence into Indian Sign Language (ISL) gloss (the words in ISL order: time first, question word last, no "is" or "the"). Each gloss word is matched to its video in ISLRTC's 10,000-term ISL dictionary, so the demo plays the sentence as official signs.

- **Direction: text → signs, not signs → text.** No camera tracking: the hearing person types, the deaf person watches. Sign recognition from video would need a video model that Adaption doesn't train, and others already work in that direction (iSign, ISLTranslate).
- **Pitch (draft):** India has about 50 lakh deaf people and fewer than 300 certified sign-language interpreters. [Name] is a small open model that turns a Hindi or English sentence into Indian Sign Language and plays it as official signs, so a nurse, teacher or clerk can be understood without waiting for an interpreter.
- **Closest work (searched 12-07):** [iSign](https://arxiv.org/html/2407.05404) (benchmark, mostly video → English), [ISLTranslate](https://arxiv.org/html/2307.05440v1) (video → English, no gloss), [ISLVT](https://doi.org/10.17632/98mzk82wbb.1) (76 English–Marathi–ISL gloss pairs). No Hindi → ISL gloss dataset or model found.
- **Dropped (already exist):** official-letter explainer (our own Chithi), Hindi scam detection, recipe scaling (Recipe Lens 4B), Modi script reading (MoScNet), BNS legal models, ASHA helpers, maths-mistake finder (VEHME).

### 1a. The framing
- **Person and sourced cost:** about 50 lakh deaf people (Census 2011, [PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2080565)) and fewer than 300 certified interpreters ([ISLRTC FAQ](https://islrtc.nic.in/faq/)): about 1 interpreter per 17,000 deaf people. Named person still to write.
- **Real data:** ISLRTC dictionary vocabulary (10,000 terms), NIOS ISL course material on grammar, iSign / ISLTranslate sentences. Licences to check.
- **The cheat it refuses:** word-for-word "signed English", and inventing a sign for a word the dictionary lacks; it fingerspells instead. Human check: fluent signers rate base and ours blind, without knowing which is which.
- **End-to-end number:** *(from the real run)*

## 2–10

*(to fill in during the discussion)*

## 6. Decisions settled now (open questions so far)

1. **Credits: use the existing 1,500 on our Adaption account (Jannet, 12-07).** The rules still say sign-up through the link shared after registration is mandatory, so ask HackCulture support (support@hackculture.in) whether the existing account counts.
2. **Hugging Face: Jannet has an account (12-07).** At build time she makes a write token named `adaption-challenge`; the session asks for it through the secure credential form, never in chat.
3. **Kaggle:** the model goes on Kaggle Models under Jannet's account; Jannet makes a new token for this entry (keys rule).
