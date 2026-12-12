# Bakaya: mentor round prep (Dec 12)

Shortlisted on 12-11. Finalists are announced Dec 14–15, and the final is Dec 20. Repo: https://github.com/JannetEkka/bakaya

## Before the call

- **Share this:** https://jannetekka.github.io/bakaya/ (once GitHub Pages is switched on). It's the same page as in the video, replaying the real 9 Dec run, so there's nothing to warm up. Also have the repo and the video open: https://github.com/JannetEkka/bakaya and `docs/bakaya-demo.mp4`.
- **If they want a live run:** the live app needs the SIE key, so it runs in the Claude session, not on your laptop. Ask Claude about 10 minutes before. A warm run takes 21.5–25.6 s; a cold one took 299.8 s on 12-09.

## The 60-second pitch (say it in your own words)

> Bakaya is for small suppliers in India who get paid late. The MSMED Act says a buyer has to pay a micro or small supplier within 45 days, and after that owes compound interest at three times the RBI bank rate. In practice Indian SMEs wait 73 days on average (Recordent, 2026). The proof a supplier needs is scattered: a WhatsApp chat in Bengali or Hindi, a photo of a signed challan, a PO PDF, a bank statement. So nobody claims the interest.
>
> Bakaya reads that pile with Superlinked SIE: OCR, PDF parsing, field extraction, translation, classification, reranking and two guard models, 62 calls across 9 models per run. Plain code then works out the due date, the interest and whether an invoice is paid. A WhatsApp "payment done" doesn't count until the bank shows it. Anything that asks for or gives up money waits for the supplier to approve it.
>
> We tested it on one pile against an answer key we hashed before the runs. The same LLM working alone got 4 of 6 checks right in each of 3 runs. Bakaya got 6 of 6. The LLM even wrote "the Act caps it at 45 days" and then used the 90-day date anyway, which put the interest at about half of the right amount.

## Questions they're likely to ask, and honest answers

**Is the data real?**
No. Rekha is a composite and every document is synthetic. The formats are real: WhatsApp's export format, a bank CSV, a PO PDF and a phone photo of a challan. The next step is one real supplier's documents, redacted, with their consent. Say this before they ask.

**How is the money worked out?**
All of it is in `bakaya/rules.py`, which has 10 tests, and no model is involved.
- **Due date:** acceptance date (from the challan photo) plus the agreed days, capped at 45 (s.15), or 15 days when nothing was agreed in writing.
- **Interest:** 3 × the RBI bank rate, compounded monthly (s.16), counted from the day after the legal due date at the rate in force that day. The rate table has one row, 5.50% from the Feb 2026 RBI policy. Later 2026 decisions weren't re-checked.
- **The example:** INV-048 is ₹1,84,000, 58 days late, so the interest is ₹4,924.

Our reading of when the interest starts is the conservative one. A lawyer should confirm it before anyone files a claim.

**What happens when the documents disagree?**
A fixed order decides:
- The law beats the contract: a 90-day PO is capped at 45 days.
- The bank beats the chat: "paid" on WhatsApp without a matching credit becomes "claimed, not received".
- When two buyers fit a bank line (C4: two Sharmas, both with a ₹48,500 invoice), it asks Rekha instead of guessing.
- Text hidden inside a document never counts as an instruction: the line is set aside.

**Where does the model judgment sit, and how wrong can it be?**
- **Matching:** the reranker's score is shown as the confidence (0.76–0.79 on the Raj Traders line). A match needs ≥ 0.50, a 0.25 lead over the next customer, a name that fits, and exactly one invoice of that amount.
- **Message labels:** the classifier got 5 of 7 hand-labelled messages right after translation, and 4 of 7 without it. A wrong label can only change how a reason is worded; it can never mark an invoice paid.
- **OCR:** it rendered the Bengali line on the challan in Devanagari script. It read the date and the "received in good condition" line correctly, and those are the parts the rules use.

**Why SIE and not one big LLM?**
The measured answer is the 4-of-6 result: the big model alone got the rule right in words and the date wrong in numbers. SIE lets each step use a small model built for that job (OCR, extraction, reranking, guarding), and the numbers move to code. Cost per call is visible in the console's credit log. We haven't measured cost against a frontier-LLM-only version, so don't claim it's cheaper.

**Can we see it live?**
The page replays a real run from 9 Dec, with every SIE call, number and stamp from it. A live run needs the SIE key, so it doesn't run on a public page. The code is in the repo; with a key, `python -m bakaya.agent --fresh` runs all five cases through SIE.

**How fast is it?**
21.5–25.6 s warm, from the raw pile to five finished cases. Cold, it's 299.8 s, mostly one translation model loading for the first time (96 s). It's a batch job for the end of the day, so the cold start isn't a problem for the user, but a live demo has to warm up first.

**Is it safe to send messages automatically?**
It doesn't send anything. Replies are drafted in the buyer's language from templates, code fills in the numbers, and Qwen3Guard checks the final text. Qwen3Guard marked the C2 reply "Controversial (PII)" because it asks for a bank slip. Anything rated Controversial, and anything that demands or waives money, waits for Rekha.

**How is it different from what already exists?**
- **Vasuli:** sends reminders from invoices typed into a dashboard.
- **CredFlow:** sends reminders from Tally.
- **ICAI's MSMEGuard:** checks the buyer's side, for their CA.

Bakaya rebuilds the debt from the messy evidence itself, applies the 45-day cap and the bank-only rule, and ties every number to its source.

**What's next?**
- One real supplier's documents.
- Voice notes as a fifth input format (SIE has Whisper).
- Partial payments.
- The ODR portal claim pack.
- A lawyer's check of the s.16 reading.
- Pulling bank statements directly instead of using CSV exports.

## What to ask the mentors

1. How will the finalist round be judged, and what would they weigh most: the live demo, the measured result, or real-world use?
2. Would one real supplier's documents before Dec 20 count for more than new features?
3. Which SIE models would they use for classifying code-mixed Hindi and Bengali messages? (GLiClass got 5 of 7 after translation; GLiNER2.5-Decide is untested.)
4. What's the right way to avoid a 5-minute cold start during the final: provisioned capacity, the $500 finalist credit, or something else?
5. Does Superlinked want anything specific in the repo for republishing it as an example?
6. Is the measured comparison convincing as it is, or would they want more piles or more runs?
