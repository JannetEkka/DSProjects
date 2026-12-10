# Design brief v2: Name That LLM (Kaggle), imitators

Tracking issue: [#88](https://github.com/JannetEkka/DSProjects/issues/88). Discussion session: https://claude.ai/code/session_016VDQoncS4SPy7aMbxqTJ34. Template: [../prep/design-brief-template.md](../prep/design-brief-template.md), adapted for a Kaggle code competition. The "result a judge sees" is the leaderboard score, and there's no demo.

**History:**
- **v1 (signed off 12-07):** sibling specialists blended into the public stack. The build session stopped it on 12-10, and Jannet decided to re-plan. Two reasons, both found by the build session on #88:
  - Kaggle gives this account 6 GPU hours a week, not about 30.
  - The same idea was tried publicly on the same stack the day after sign-off and didn't move the score: 0.721–0.728 blended in, and 0.730 against 0.729 as a tie-break ([thread 766139](https://www.kaggle.com/competitions/name-that-llm/discussion/766139)).
- **v2 (this brief, 12-10):** written after a full research pass. All 1,999 public notebooks and 175 forum threads were read through Kaggle's API ([findings on #88](https://github.com/JannetEkka/DSProjects/issues/88#issuecomment-7595102918)).

## 0. The competition, in one screen

- **Link:** https://www.kaggle.com/competitions/name-that-llm
- **Final deadline:** **Jan 13, 23:59 UTC = Jan 14, 05:29 IST** (from the Timeline page). The API's field says a day later, and we plan on the earlier date. Jannet is already entered.
- **Task:** name which of **18 models** wrote each passage.
  - **Claude (5):** `claude-fable-5`, `claude-opus-4-6`, `claude-opus-4-8`, `claude-opus-5`, `claude-sonnet-5`
  - **GPT (5):** `gpt-5.5`, `gpt-5.6-luna`, `gpt-5.6-sol`, `gpt-5.6-terra`, `gpt-6-astra`
  - **Gemini (4):** `gemini-3.1-pro-preview`, `gemini-3.6-flash`, `gemini-3.7-flash`, `gemini-3.8-flash`
  - **GLM (2):** `glm-5.3`, `glm-5.3-flash`. These are open models: their weights are public.
  - **One model each:** `qwen3.8-max`, `kimi-k3`
- **Data:**
  - `train.csv` has 2,699 passages: 150 prompts, each answered once by each model.
  - The hidden test has about 4,000 passages on new prompts. The public board scores about 40% of them.
  - The forum's reading is that a test prompt has only 1–2 passages. The hosts haven't confirmed it.
- **Metric: balanced accuracy.** Each model's recall (the share of its passages we label correctly), averaged over the 18 models.
- **Rules that shape the design:**
  - The submission notebook runs with **internet off** and finishes in **9 hours or less**.
  - Free public data and pretrained models are allowed.
  - 5 submissions a day; 2 final submissions.
- **Prize:** 10 × $5,000, so places 1 to 10 pay the same.
- **Money:** none of our own. All data is public, and compute is Kaggle's free quota. The Model Proxy is not for making training data (host ruling, [thread 752084](https://www.kaggle.com/competitions/name-that-llm/discussion/752084)), so we don't use it for that.

### 0a. Every point on the table

| Source | Prize | What it takes | Taking it? |
|---|---|---|---|
| Final private leaderboard, places 1–10 | $5,000 each | Private balanced accuracy in the top 10 | Yes (Jannet, 12-07 and 12-10: "we keep trying to find ways to get 80+") |

### 0b. Where the field is (Kaggle API, 12-10 17:23 UTC)

- **The board:** 8,948 teams.
  - 1st is 0.835 and 2nd is 0.834; the 2nd team got there in only 23 submissions.
  - **10th is 0.804.**
  - 15 teams are at 0.80 or above, 88 at 0.74 or above, and 908 at 0.730 or above.
- **Public notebooks** have stayed at 0.730 since 11-27. None of the top-15 teams publishes its current code.
- **Best single models on the board:**
  - 0.608, Llama-3B ([766139](https://www.kaggle.com/competitions/name-that-llm/discussion/766139)).
  - 0.628, Qwen3-8B ([754860](https://www.kaggle.com/competitions/name-that-llm/discussion/754860)).
  - 0.648, Qwen3.8-27B ([tarunnn123/ntl-run6a-closest-fold0](https://www.kaggle.com/datasets/tarunnn123/ntl-run6a-closest-fold0)). It scores 0.711 on its own held-out fold, so held-out scores read about 0.06 above the board.
- **Adding one more classifier to the 0.730 stack lowered the score** in every public test we found:
  - 0.721–0.728 against 0.729 ([766139](https://www.kaggle.com/competitions/name-that-llm/discussion/766139)).
  - 22 attempts by one competitor, all below their base ([763827](https://www.kaggle.com/competitions/name-that-llm/discussion/763827)).
- **What did move the public board:** asking the open GLM models how likely each passage is. It took the board from 0.682 to 0.689 ([estopadilla](https://www.kaggle.com/code/estopadilla/0-689-real-glm-5-3-likelihood-on-2xt4)), and refined versions reached 0.730. Out of fold it adds about +0.04 ([761507](https://www.kaggle.com/competitions/name-that-llm/discussion/761507)).

## 1. The idea

**One sentence:** for each of the 14 closed sibling models (5 Claude, 5 GPT, 4 Gemini), fine-tune a small open language model to write like it. These are the **imitators**. Then score every passage with each imitator in its family and use "which imitator finds this text most natural" as new evidence, next to the public stack.

**Why it should work (our measurement, 12-10):** we used the public GLM likelihood features ([lumibee/ntl-prefixb-full-115](https://www.kaggle.com/datasets/lumibee/ntl-prefixb-full-115)) on all 2,699 train passages, with 5 prompt-grouped folds and logistic regression.

| Within one family | Text features (char TF-IDF) | Likelihood under GLM |
|---|---|---|
| glm-5.3 vs glm-5.3-flash (chance 0.50) | 0.523 | **0.903** |
| Claude ×5 (chance 0.20) | 0.462 | 0.282 |
| GPT ×5 (chance 0.20) | 0.379 | 0.299 |
| Gemini ×4 (chance 0.25) | 0.440 | 0.340 |

- The model that **wrote** the text separates two siblings that text can't (0.52 → 0.90).
- A model that didn't write it barely helps.
- For the 14 closed models we can't ask the writer, so we ask the closest copy we can make: an imitator.

**What we don't know:** how much of the real writer's signal an imitator keeps. That's what the pilot (section 2) measures, before we spend more.

**Closest existing work (lessons 0):**
- **Authorial Language Models** fine-tune one language model per human author and attribute a text to the author whose model finds it least surprising ([arXiv 2401.12005](https://arxiv.org/abs/2401.12005)).
- **DALD** trains a LoRA copy of a closed model from fewer than 10K of its outputs, to detect that model's text ([arXiv 2406.05232](https://arxiv.org/abs/2406.05232), NeurIPS 2024).
- **In this competition:** not tried in any of the 175 threads or 1,999 notebooks (search on 12-10). The public stack is all classifiers plus the real GLM.

**Considered and not picked (for now):**
- **Another classifier in the stack.** Every public test of this lowered the score (section 0b).
- **Generating our own data.** It needs paid APIs, or keys we'd have to publish data for, and the Proxy is ruled out. The pool already has 348,023 passages.
- **Test-time prompt grouping.** It's worth about nothing with 1–2 passages per prompt ([750213](https://www.kaggle.com/competitions/name-that-llm/discussion/750213)).
- **Next in line if the pilot fails:**
  - Retrain a reader with the "closest-first" host-style stage, which added +0.024 on one 27B reader's held-out fold.
  - Add the public 27B reader as a stack member.

### 1a. The framing (adapted: a leaderboard has no end user)
- **The measured comparison:** private balanced accuracy of our final notebook against the unchanged fork, on the same hidden test.
- **Real data:** competition data plus the public open pool v20, credited.
- **The cheat it refuses: leakage.**
  - The imitators must never see a train passage, or a pool passage that re-answers a train prompt. The pool's `flag_train_prompt_regen` and `flag_near_train_prompt` mark these rows, and we drop them.
  - The build checks this by text hash and stops on any overlap.
- **End-to-end number:** the scoring run's time against the 9-hour limit. The fork's own deadlines are logged.

## 2. The measured comparison (decided before building)

### The pilot: 6 imitators, one go/stop decision

- **Models:** Gemini 3.6 / 3.7 / 3.8 Flash and GPT-5.6 luna / sol / terra. These are the two trios the public stack confuses most.
- **What the imitators must beat:** the public stack's three main readers, as true held-out predictions ([kaushikkaushik/ntl-honest-oof-l24-readers](https://www.kaggle.com/datasets/kaushikkaushik/ntl-honest-oof-l24-readers)). Blended 3/2/1 as in the public notebooks, we reproduced **0.643** overall on 12-10.
  - **Gemini Flash trio:** 0.651 within the family (chance 0.33). Per-model recall: 3.7 is 0.52 and 3.8 is 0.59.
  - **GPT-5.6 trio:** 0.696 within the family. sol's recall is 0.50.
- **The test:**
  1. Score all 900 train passages of the two trios (150 prompts × 6 models) with the base model and the 6 imitators. The imitators never saw these passages.
  2. Fit a small head (logistic regression) on the imitator features with 5 prompt-grouped folds.
  3. Add its within-family log-odds to the reader blend. Compare within-family balanced accuracy with and without it.
  4. Bootstrap over the 150 prompts (1,000 resamples) for a 95% interval.
- **Go** if the two trios together gain **+0.03 or more** with the interval above 0. For comparison, the GLM stage added about +0.04 out of fold.
- **Stop** otherwise, and move to the next lever in section 1.
- **Also reported:** the imitators alone (within-family accuracy against chance and against char TF-IDF), and which pairs they separate.

### The full version: board A/B against the fork

- Our notebook and the unchanged fork are each submitted **twice**.
- A change stays only if it wins on average by more than the noise seen on this stack, about 0.003 between identical runs ([761507](https://www.kaggle.com/competitions/name-that-llm/discussion/761507)).

## 3. What we see first

A table on #88 after each step:
- the pilot's gate numbers (gain and interval per trio);
- then, per submission: public score, fork score, run time against 9 h, and GPU and TPU hours used.

## 4. Architecture

```
TRAINING (Kaggle TPU v5e-8, internet on, 20 h a week, free)
  open pool v20 ──► leak filter ──► source/prompt-matched sample per model
        │
        ▼
  Qwen3-4B-Base + one LoRA adapter per model (causal language-model loss)
  input: "Write one paragraph of about {N} words.\n\n{passage}"   (loss on the passage only)
        │
        ▼
  14 imitator adapters (pilot: 6) ──► saved as a private Kaggle dataset

SCORING TRAIN (same TPU session) ──► per-passage features ──► head fitted on train.csv (prompt-grouped)

SUBMISSION NOTEBOOK (2×T4, internet off, ≤ 9 h)
  passage ──► [A] forked 0.730 stack (unchanged) ──► 18 probabilities
                                                       │ family = sum of probabilities per family
                                                       ▼
          [B] imitator stage: base + the family's imitators score the passage
              (Claude 5 / GPT 5 / Gemini 4; GLM keeps the real GLM stage)
                                                       │ features ──► head ──► within-family log-odds
                                                       ▼
          [C] blend inside the family: stack log-probs + w × imitator log-odds
                                                       ▼
          [D] the fork's GLM stage and final pass (unchanged; their deadlines adapt to time left)
                                                       ▼
                                               submission.parquet
```

**Model judgment vs fixed rules:**
- **The models** give probabilities: the stack, the imitators and the GLM stage.
- **The code decides:**
  - the family (sum of probabilities);
  - which imitators score a passage (only its family's);
  - the blend weight `w`, chosen out of fold on train, never on the public board;
  - the time guard (skip the stage if it would pass its deadline);
  - the fallback (on any failure, the fork's answer).

**Why one shared base with adapters:**
- All imitators start from the same model, so text difficulty and topic affect them equally.
- The difference between two imitators' scores then reflects the writers' habits.
- We also compare each imitator against the base model without an adapter (the "lift"), which removes how hard the text is in general.

**Hosting and cost:** everything stays on Kaggle.
- TPU quota trains and scores the imitators.
- Light commits cost minutes of GPU.
- Scoring runs don't use quota (checked on 12-10).
- No paid service.

## 5. The flow, step by step

1. **Data.** For each pilot model, take up to 7,000 leak-free pool passages.
   - Use **matched passages** where they exist, so siblings are trained on the same prompts and sources:
     - 3.7 vs 3.8: c0nn1e's 3,418 matched pairs and davidpiln's set;
     - 623 prompts answered by all three Flash models;
     - 10,965 prompts answered by all three GPT-5.6 models.
   - gemini-3.7-flash has only 7,035 passages from 6 sources, so 7,000 per model keeps the six equal.
2. **Train** the 6 LoRA adapters on the TPU.
   - One adapter per chip, in parallel.
   - Fixed length buckets (128/256/384 tokens) and the forum's XLA lessons (766139, 754657).
   - 1 epoch first.
3. **Score** the 2,699 train passages with the base model and each adapter. Per (passage, imitator) features:
   - mean log-probability;
   - mean lift over the base;
   - 10/50/90% quantiles;
   - mean entropy;
   - plus the differences between sibling imitators.
4. **Gate** (section 2). Post the numbers on #88.
5. **If go:**
   - Train the other 8 imitators: Claude ×5, gemini-3.1-pro-preview, gpt-5.5, gpt-6-astra. Use up to 20,000 passages per model if the pilot shows that more data helps.
   - Fit the full head.
   - Pick `w` per family out of fold.
6. **Integrate** stage [B]/[C] into the fork, with a time guard and fallback.
   - Measure its time on the T4s with a light commit plus a timing run on 200 train passages.
7. **Submit** ours and the fork twice each. Keep it only if it wins beyond the noise.
8. **Iterate on the worst remaining pairs** until Jan 10:
   - more matched data;
   - a larger base (Qwen3-8B-Base) if time allows;
   - the next levers in section 1.
9. **Finals:** Jannet picks 2. The default pair is the best local result and the best public result.

**Bad input:** any failure in the imitator stage falls back to the fork's probabilities. The notebook always writes a valid `submission.parquet`.

## 6. Decisions settled now

- **Goal:** top 10, at about 0.805 or above (Jannet, 12-07 and 12-10).
- **Lever:** imitators (Jannet, 12-10: "go with imitators").
- **Base model:** Qwen3-4B-Base. It's on Kaggle Models (`qwen-lm/qwen-3`, `4b-base`) and already used by the public stack. LoRA rank 16 on attention and MLP layers. Fallback for speed: Qwen3-1.7B-Base.
- **Data rules:**
  - Open pool v20 only, minus rows flagged as re-answering train prompts.
  - Kaggle-Proxy-made public rows are allowed by the hosts and kept.
  - No train passage is ever used to train an imitator.
- **Pilot gate:** +0.03 within-family, combined over the two trios, with the prompt-bootstrap interval above 0.
- **Board rule:** two submissions per variant; keep only gains beyond the noise.
- **Compute:**
  - TPU for training and scoring train (20 h a week). Push jobs early, because the queue can be a day.
  - GPU only for light commits and timing checks (6 h a week).
  - Free Colab or Lightning are backups only, after asking Jannet.
- **Keys:** only `KAGGLE_NTL_API_TOKEN`, through `KAGGLE_API_TOKEN="$KAGGLE_NTL_API_TOKEN" kaggle …`. The gemma4 network secret was removed on 12-10, and a fake key now gets HTTP 401.
- **Our trained adapters** go in a private Kaggle dataset attached to our notebook. All public inputs are credited in the notebook.

## 7. Acceptance conditions

- [ ] Leak check printed 0 overlapping texts and 0 flagged prompts in every imitator's training data.
- [ ] Pilot: 6 adapters trained; train features computed; gate table posted on #88 with the interval.
- [ ] Gate decision recorded on #88: go or stop, with the numbers.
- [ ] (If go) 14 adapters trained; head fitted with prompt-grouped folds; `w` chosen out of fold.
- [ ] Submission notebook: imitator stage with a time guard and fallback.
  - Removing the adapters still gives a valid submission.
  - The measured stage time is posted.
- [ ] Two board submissions each for ours and the fork, with the difference and the noise stated.
- [ ] TPU and GPU hours used each week logged on #88.
- [ ] Every public notebook and dataset used is credited in the notebook.

## 8. Demo plan

None. Kaggle scores the notebook. Each result post on #88 states the impact as the score against the fork, from the same hidden test.

## 9. Jannet's check

Jannet's explain-back answers (12-10), with gaps found and fixed: *(to be filled in from the discussion)*

**Signed off:** *(pending)*

## 10. The build prompt

> You are the **build session** for Kaggle's **Name That LLM** (tracking issue JannetEkka/DSProjects#88). Read `hackathons/name-that-llm/design.md` (v2, imitators) first; it is the spec. Final deadline **Jan 13, 23:59 UTC (Jan 14, 05:29 IST)**.
>
> Rules: no own money (Kaggle's free TPU and GPU quota only; the Model Proxy is not used for training data); only this entry's key, `KAGGLE_API_TOKEN="$KAGGLE_NTL_API_TOKEN" kaggle …`; every repo change through a PR for Jannet, never push to main; explain each step to Jannet in plain words. Every GitHub comment ends with the footer `---\n_Generated by [Claude Code](https://claude.ai/code)_`.
>
> Work in the order of section 5 and stop at the gate:
> 1. Build the leak-filtered, matched training sets for the 6 pilot models (section 5 step 1); print the leak check.
> 2. Push one TPU v5e-8 notebook (accelerator `TpuV5E8`, internet on) that trains the 6 LoRA adapters on Qwen3-4B-Base, one per chip, and then scores all 2,699 train passages with the base and each adapter, saving the per-token statistics. Use fixed length buckets and the XLA lessons in threads 766139 and 754657. Push it as early as possible: the queue can take a day.
> 3. On CPU, compute the features, fit the head with 5 prompt-grouped folds, and run the gate against the honest OOF reader blend (kaushikkaushik/ntl-honest-oof-l24-readers, 3/2/1, which reproduces 0.643). Post the gate table and the go/stop on #88, and stop for Jannet.
>
> Only after Jannet's go: steps 5–9 of section 5.
>
> Model judgment vs rules: the models give probabilities; the code decides the family, which imitators run, the blend weight (chosen out of fold), the time guard and the fallback.
