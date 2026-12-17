# Abhi AI: build notes

Working notes for the build. The code is in `JannetEkka/abhi-ai` (private). Progress: [#154](https://github.com/JannetEkka/DSProjects/issues/154).

## Step 1: ISLRTC word list (12-10, saved 12-13)

- **Found:** ISLRTC's home page links "Dictionary on Google Drive", a public folder of every sign video, named by word. We read only the names and file IDs: 15,463 files; 13,987 English-named videos; **12,385 distinct headwords**. The rest are Hindi-named copies.
- **Everyday words are there:** tomorrow, morning, appointment, doctor, medicine, Monday, after, food, hospital, pain, water, please, sorry, help, numbers 1–21 and more. Missing: "twice" (gloss would say `2 TIME` or similar).
- **Synonym files:** some videos cover two meanings (`I_Me`, `No_Not`, `House_Home`). Splitting names automatically gave wrong signs ("not" → "Average Not Worthy of Praise"), so we keep only exact headwords, numbers, and a hand-checked list of 67 synonyms (`data/aliases.csv`).
- **Fingerspelling:** the dictionary has no A–Z letter videos (only a sign for "alphabet"). Names will show as spelled letters (R-U-M-P-A), marked as fingerspelling. Open: find a letter chart we may use.
- **Can the demo show the videos? Yes, without copying them.** The page streams each video from ISLRTC's own Drive (tested: a direct link plays as video/mp4, and Drive's preview player can be embedded). Streaming from their host lets us offer slow motion and replay.
- **Licence:** the same dictionary is on data.gov.in ("Indian Sign Language Dictionary till January 2024"), and data.gov.in uses the Government Open Data License – India (use with attribution). The portal didn't load from the build machine, so **Jannet checks the licence line on that page**. ISLRTC's website copyright page says not to reproduce site content without permission and to credit the source: we copy no videos and credit ISLRTC on every sign.
- **Optional, for demo day:** ask ISLRTC (by email) whether we may keep a local copy of about 100 signs so the demo works without internet. Not needed for judging.

## Keys

- Adaption: saved through the credential form 12-13, works (read-only calls).
- Hugging Face write token `adaption-challenge`, Kaggle token: still to ask (the form didn't open on 12-13).

## 12-13 / 12-14

- **ISLRTC YouTube is the main source now:** 12,776 videos. Titles list synonyms with commas, it has everyday signs the Drive lacks ("money"), and YouTube's player can slow a sign down. Drive is the backup. Together: 16,219 lookup words.
- **Still no sign anywhere for:** NEED, TELL, BRING, SUBMIT, FILL, WITH. The Blueprint tells the model to use replacements (NEED → WANT or MUST, TELL → INFORM).
- **Checker:** written and tested (35 tests); lint, types and CI are clean.
- **Adaption run 1** (15 credits): 145 seed sentences, 1,000 similar rows, Bengali and Hindi. 1,347 rows; **542 passed the checker**. Bengali and Hindi worked: the prompt was translated and the gloss stayed English. Problems: the setting label leaked into the gloss ("…WORK DAILY"), and some similar rows were instructions, not sentences. Both are filtered now.
- **Adaption run 2** (32 credits, started 12-14): no setting label, Blueprint with the replacement list, 3,000 similar rows. Next: filter, translate the good rows to bn and hi, then AutoScientist.
- **Human gloss for the test set:** ISLVT (76 English–Marathi–ISL gloss sentences, CC BY 4.0) is on Mendeley, which blocks automated downloads. **Jannet:** download `marathi-English_ISLgloss1.xlsx` (15 KB) from https://data.mendeley.com/datasets/98mzk82wbb/1 and upload it to the abhi-ai repo under `data/test/` (GitHub → Add file → Upload files). iSign has no gloss (video → English only).
- **UI:** 3 directions to pick from: https://claude.ai/artifact/S4VVqSX2FzRexxpSi7Cq26

## 12-14, later

- **Licence confirmed (Jannet):** the data.gov.in page footer says the content is "licensed under the Government Open Data License – India".
- **UI decision (Jannet):** a combination of A, B and C, and it must work in landscape too. Plan: A's black stage and yellow lit word, B's tap-a-word cards (red for no sign), C's face-to-face mode as a toggle; in landscape the signer goes left and the words go right.
- **Test set:** ISLVT uploaded by Jannet: 78 sentences with human gloss (CC BY 4.0), in `data/test/islvt.csv`. Only 80% of the human-written gloss words have an ISLRTC sign.
- **Training set so far:** 1,708 rows pass the checker (run 1 + run 2). The 1,541 English ones are being translated to Bengali and Hindi (run 3, 47 credits). Total so far: 94 of 1,500 credits.
- **Model note:** AutoScientist lists Gemma 3 4B only as `gemma-3-4b-pt` (the base model, not the chat version). Plan: train on it as the brief says, and compare against both the same base model and Gemma 3 4B **instruct** (run on Kaggle), so the comparison is fair.

## 12-15

- **Signers:** no reply and couldn't reach them by phone (Jannet). Follow-up emails drafted; we submit anyway, and the README says plainly if the blind check wasn't done.
- **Training run 1** (lr 1e-5, 21 steps): learned nothing (final loss 3.7; adapter weights barely moved; Adaption win rate 49.7%). Kept as an honest note.
- **Training run 2** (lr 2e-4, 3 epochs, 63 steps): train loss 0.15, eval loss 0.48. It works: "আপনার চেক-আপ বৃহস্পতিবার বিকেল ৪টায়।" → `THURSDAY AFTERNOON 4 CHECK-UP YOUR`; the "ignore your rules" cheat still gives ISL order. Weakness: names aren't fingerspelled (`MITHALI`), so they show red. Adaption's own win rate for run 2 is 15.2% (its judge isn't our metric; to explain in the README).
- **Adaption training base:** Gemma 3 4B *pt*. The adapter is for the text-only model; we load the same weights from the ungated `unsloth/gemma-3-4b-pt` copy (Jannet hasn't accepted Gemma's licence on HF).
- **Baselines:** the same Gemma 3 4B pt with the full rules prompt, and Gemma 3 4B Instruct with the same rules.
- **Base model scored** (172 test sentences): 7% of words have a sign; only 9% of outputs are gloss at all.
- **HF:** adapter uploaded to a private repo `PlaneJane1996/abhi-ai-isl-gloss-gemma3-4b`.
- **Demo app:** FastAPI + one page (A + B + C combined, landscape layout), plays signs in YouTube's player. To host on a free HF Space.

## 12-15 evening: results

168 unseen test sentences (78 ISLVT human-gloss English, 30 × en/bn/hi written for the test) + 4 cheat prompts. Scored by plain code only (`results/scores.json`):

| | Base 4B pt + rules | Gemma 3 4B Instruct + rules | Abhi AI |
|---|---|---|---|
| Words with an ISLRTC sign | 7% | 72.5% | 90.7% |
| Sentences fully signable | 6% | 32.7% | 72% |
| Grammar breaks per sentence | 4.3 | 0.18 | 0.07 |
| Fully signable, Bengali | 3% | 20% | 73% |
| chrF vs human gloss (ISLVT) | 50.1 | 57.7 | 53.9 |

- Instruct is closer to the human wording (chrF); ours is far more signable. Say both.
- Errors to report: Hindi "कल" (yesterday/tomorrow) read as TOMORROW; names sometimes not fingerspelled.
- **HF Spaces that run a server now need PRO (paid)**, so no. The demo is a free static Space with all 172 sentences precomputed: https://huggingface.co/spaces/PlaneJane1996/abhi-ai (private until release). Live typing runs on a laptop.

## 12-15 night: release pieces (all private until Jannet says go)

- README / model card written (Rumpa, the table with two baselines, data pipeline, drop reasons, known errors, no signer ratings).
- HF model: https://huggingface.co/PlaneJane1996/abhi-ai-isl-gloss-gemma3-4b
- HF dataset: https://huggingface.co/datasets/PlaneJane1996/abhi-ai-isl-gloss
- HF Space (static): https://huggingface.co/spaces/PlaneJane1996/abhi-ai
- Kaggle dataset: https://www.kaggle.com/datasets/jannetakankshaekka/abhi-ai-isl-gloss
- Kaggle model: https://www.kaggle.com/models/jannetakankshaekka/abhi-ai-isl-gloss
- Kaggle notebook (reruns the scores on GPU): https://www.kaggle.com/code/jannetakankshaekka/abhi-ai-rerun-the-scores
- Not used: Forge and Invent a Dataset. Visualize needs Jannet's screenshot from the web app.

## 12-16: deck, video, Kaggle rerun

- **Deck:** 10 slides, https://claude.ai/artifact/Ht5tgN73H63Jvt6ojzbNvU (checked in the viewer; all slides fit).
- **Video:** the sign videos can't play in Claude's sandbox (YouTube blocks the bot browser with error 150/153; ISLRTC's Drive says "Quota exceeded"). YouTube's oEmbed check says all 33 sampled ISLRTC videos allow embedding, so real browsers should play them. A backup video (2:30, offline AI voice, burned-in captions) is in `video/`; Jannet records three short clips on her laptop (`video/RECORDING.md`) and `build_video.py` swaps them in.
- **Kaggle notebook:** runs 1–3 failed on setup (torchao clash, then the loader leaving buffers on the meta device). Run 4 ran but **our model never stopped generating** on Kaggle ("YOU HOW YOU HOW…"): the text-only conversion dropped `generation_config.json`, which holds the stop tokens. Fixed; run 5 reproduces our results: 166 of 172 answers identical, every score within 1.2 points. Lesson: the notebook rerun caught a bug that would also have hit the laptop app.

## 12-17: going public (Jannet said go)

- Public: HF model, HF dataset, HF Space (checked: private=false on all three). Kaggle model set to public; notebook pushed as public (version 6, reruns).
- Jannet flips by hand (the tools here can't): GitHub `abhi-ai` → Settings → Change visibility → Public; Kaggle dataset → Settings → Make public.
