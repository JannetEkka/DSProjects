# Design brief: Name That LLM (Kaggle)

Tracking issue: [#88](https://github.com/JannetEkka/DSProjects/issues/88). Discussion session: https://claude.ai/code/session_016VDQoncS4SPy7aMbxqTJ34. Template: [../prep/design-brief-template.md](../prep/design-brief-template.md), adapted for a Kaggle code competition: the "result a judge sees" is the leaderboard score, and there's no demo.

## 0. The competition, in one screen

- **Link:** https://www.kaggle.com/competitions/name-that-llm
- **Final deadline:** **Jan 13, 23:59 UTC = Jan 14, 05:29 IST**. That's from the Timeline page. The API's deadline field says a day later, and we plan on the earlier date. The entry deadline (Jan 7, 05:29 IST) doesn't matter to us because Jannet is already entered.
- **Task:** for each passage, name which of **18 models** wrote it.
- **The labels** (from `train.csv`, 150 passages each, 149 for `claude-fable-5`):
  - **Claude (5):** `claude-fable-5`, `claude-opus-4-6`, `claude-opus-4-8`, `claude-opus-5`, `claude-sonnet-5`
  - **GPT (5):** `gpt-5.5`, `gpt-5.6-luna`, `gpt-5.6-sol`, `gpt-5.6-terra`, `gpt-6-astra`
  - **Gemini (4):** `gemini-3.1-pro-preview`, `gemini-3.6-flash`, `gemini-3.7-flash`, `gemini-3.8-flash`
  - **GLM (2):** `glm-5.3`, `glm-5.3-flash`
  - **One model each:** `qwen3.8-max`, `kimi-k3`
- **Data:**
  - `train.csv` has 2,699 passages over 150 prompts. Each prompt was answered once by each of the 18 models. The columns are `id`, `prompt_id`, `text` and `model`.
  - The hidden test has about 4,000 passages, on prompts that aren't in train.
- **Metric: balanced accuracy.** For each model, take the share of its passages we label correctly, then average over the 18 models, so every model counts equally. The public and private boards use different mixes of models.
- **Rules that shape the design:**
  - The submission is a notebook that runs with **internet off**, finishes in **9 hours or less** on CPU or GPU, and writes `submission.parquet`.
  - Free public external data and pretrained models are allowed.
  - We get 5 submissions a day and choose 2 finals. Teams can have up to 5 people.
- **Prizes:** 10 × $5,000, so 10th place pays the same as 1st. Winners license their code under an open licence.
- **Money:** none of our own. There's no card or purchase anywhere in the competition. All data is public, generation goes through Kaggle's free Model Proxy quota, and compute is Kaggle's free GPU quota.

### 0a. Every point on the table

| Source | Prize | What it takes | Taking it? |
|---|---|---|---|
| Final private leaderboard, places 1–10 | $5,000 each | Private balanced accuracy in the top 10 | Yes, it's the goal (Jannet, 12-07) |

There are no bonus, track or community prizes. The only lever is the score.

### 0b. Where the field is (Kaggle API, 12-07)

- **8,490 teams.** The public board's top score is **0.829**, and **10th place is 0.802**. On 11-23 the top was 0.809, and on 11-16 the top 20 ranged from 0.755 to 0.775.
- **The best public notebooks score 0.730.** One example is [ozertuu "Residual Sibling Gating + PB115 Hybrid"](https://www.kaggle.com/code/ozertuu/0-730-residual-sibling-gating-pb115-hybrid). It's a stack of about 40 public models plus a GLM likelihood stage, and it runs on two T4 GPUs.
- **The gap from a plain fork to 10th place is about 0.07.**
- **Public data:**
  - [crtproduction/name-that-llm-open-pool](https://www.kaggle.com/datasets/crtproduction/name-that-llm-open-pool): 245,586 passages from all 18 models (v18, 11-30).
  - [prvsiyan's extended dataset](https://www.kaggle.com/datasets/prvsiyan/prvsiyans-extended-name-that-llm-dataset): 810 prompts, with 300 complete 18-model prompt blocks.
  - [seyitkaangunes extra API passages](https://www.kaggle.com/datasets/seyitkaangunes/ntl-extra-api-passages): 5 Claude models × 1,000 new prompts.
  - [lucasboesen free-proxy generations](https://www.kaggle.com/datasets/lucasboesen/ntl-free-proxy-generations): GPT and Gemini passages made through Kaggle's free Model Proxy.

## 1. The idea

**One sentence:** start from the best public stack, then add **one sibling specialist per model family**, trained on the 245K public pool. Every change is judged on an honest local test, not only on the public board.

**Why this and not the obvious move:**
- **Telling the labs apart is easy.** For example, the share of passages with an em dash is 0–1% for Gemini and 63–83% for Claude.
- **The points are lost between siblings**: 5 Claude, 5 GPT, 4 Gemini and 2 GLM models.
- **Most top teams have forked the same 0.730 stack**, and many of its settings were tuned to the public board.
- **Our edge comes from two things:**
  - Models that only learn "which sibling?" within one family.
  - Choosing settings on a test that matches the hidden data, which should hold up better when the private board uses a different mix of models.

**Considered and not picked:**
- **Our own n-gram baseline first** (11-16, approach 1). It's good for learning, but it's far below 0.80, and the goal is a top-10 finish.
- **A plain fork.** It's about 0.07 short of 10th place.
- **A bigger model trained on free Colab.**
  - Colab's free GPU is the same T4 as Kaggle's, so it adds hours, not size.
  - Whatever we train still has to run inside Kaggle's 9-hour, internet-off run.
  - It stays as a backup if Kaggle's weekly GPU quota runs out.
- **Generating passages with the Meta, Grok or NVIDIA APIs** (Jannet's question, 12-07).
  - Llama and Grok aren't among the 18 labels.
  - Another provider's version of GLM, Qwen or Kimi gives wrongly labelled data unless the version matches exactly.
  - Meta and Nebius have Jannet's card on file.
  - The public pool already covers all 18 models.
  - If we need more data, we use Kaggle's free Model Proxy.

### 1a. The framing (adapted: a leaderboard competition has no end user)

- **What changes, measured:** the private balanced accuracy of our final submission compared with the unchanged fork. Both are scored by Kaggle on the same hidden test, and each sibling pair's confusion rate is measured on our local test.
- **Real data:** the competition's own data plus the public pool, credited.
- **The cheat it refuses: leakage.** A passage or prompt the model trained on must never be in the local test. The build checks this by `prompt_id` and by exact text hash, and stops if any overlap is found.
- **End-to-end number:** the notebook's run time on Kaggle against the 9-hour limit, measured on every submission.

## 2. The measured comparison (decided before building)

- **Our ruler is a local test built to look like the hidden test.**
  - It uses prompts that no model in the stack trained on, taken from the 300 complete 18-model blocks in prvsiyan's dataset after removing any overlap with the pool. If too few blocks survive, we hold out prompts from the pool instead.
  - We sample **2 passages per prompt**.
  - We score it with balanced accuracy.
  - The [GoPain forum tip](https://www.kaggle.com/competitions/name-that-llm/discussion) reported that this protocol tracked the board at a correlation of 0.91, against 0.13 for full 18-passage groups.
- **"Before":** the fork, submitted unchanged by us, plus its score on the local test.
- **"After":** the fork plus our specialists, on the same local test and on the board.
- **Keep rule:** a change stays only if it beats the fork on the local test **and** beats it on the public board by more than about 0.012, averaged over two submissions. 0.012 is the spread one public author measured for identical code.
- **If it doesn't work:** we say so on #88 with the numbers. The fork alone is not a top-10 entry.

## 3. What we see first

A table on #88 after every submission, with one row per submission: local score, public score, the sibling confusion table's worst pair, and run time against the 9 hours.

## 4. Architecture

```
 passage ──► [A] forked 0.730 stack ──► 18 probabilities
                                         │
                                         ▼
                         [B] family = sum of probabilities per family
                                         │ (Claude / GPT / Gemini / GLM / Qwen / Kimi)
                                         ▼
          [C] family specialist (Claude 5-way, GPT 5-way, Gemini 4-way, GLM 2-way)
              trained only on that family's passages from the 245K pool
                                         │ sibling probabilities
                                         ▼
 [D] blend: stack's sibling split × (1−w) + specialist's split × w, inside the family
                                         ▼
 [E] one-per-prompt adjustment (already in the stack: Sinkhorn balancing per prompt_id)
                                         ▼
                                  submission.parquet
```

**Model judgment vs fixed rules:**
- **The models** (stack and specialists) give probabilities.
- **The code** decides everything else:
  - the family, as the sum of probabilities;
  - the blend weight `w`, picked on the local test only, never on the public board;
  - the one-per-prompt adjustment;
  - the time guard: if the run is projected to pass 8 hours, skip the specialists and write the fork's answer.
- **Qwen and Kimi** have no siblings, so no specialist is needed for them.

**Specialists:**
- Each one is a small encoder (DeBERTa-v3 or ModernBERT) or a small LLM with **LoRA**. LoRA adapts a pretrained model by training a small add-on instead of the whole model.
- They're trained on Kaggle's GPU. Free Colab is the backup if the weekly quota runs out.
- The build session picks the model size from measured time: each specialist must add no more than the time the fork leaves free in the 9-hour run.

**Hosting and cost:**
- Everything is on Kaggle: notebooks, datasets for our trained weights, and GPU quota, including the hours #95 doesn't use (Jannet, 12-07).
- No paid service.

## 5. The flow, step by step

1. Fork the 0.730 notebook and run it once unchanged. Record the public score and run time. This is the "before".
2. Build the local test (section 2), check it for leakage, and score the fork's stack on it. This needs the fork's outputs on local passages, which means running its inference on them. If that alone is too slow, use a subset and say so.
3. Make the confusion table from the local test: for each true model, what the fork predicted. Name the worst sibling pairs.
4. Train the four specialists on the pool, minus the local test's prompts. Report each one's within-family accuracy on the local test.
5. Blend (section 4 [D]). Pick `w` per family on the local test.
6. Submit twice. Apply the keep rule.
7. Repeat steps 4–6 for the worst remaining pair. Ideas: more data for that pair through Kaggle's free Model Proxy, or a larger specialist for that family.
8. Jannet picks the 2 finals: the best on the local test and the best on the public board. If those are the same submission, the second final is the unchanged fork.

**Bad input:** the notebook must still write a valid `submission.parquet` if any specialist fails to load, by falling back to the fork's probabilities.

## 6. Decisions settled now

- **Goal:** a top-10 finish (Jannet, 12-07).
- **Forks and public data:** anything the rules allow, with credits (Jannet, 12-07).
- **GPU:** this entry gets #95's unused Kaggle GPU hours (Jannet, 12-07).
- **Deadline:** we plan on Jan 13, 23:59 UTC.
- **Kaggle key:** the build session uses only the Kaggle token set up for this entry. Never reuse `KAGGLE_API_TOKEN` from another entry. If none exists yet, Jannet creates one:
  1. On kaggle.com, go to **Settings → API → Generate New Token** and name it `name-that-llm`.
  2. Add it to the cloud environment's settings as **`KAGGLE_NTL_API_TOKEN`**.
  3. A new variable only reaches sessions started after it's added, so start the build session afterwards.
  4. The build session runs the CLI with `KAGGLE_API_TOKEN="$KAGGLE_NTL_API_TOKEN" kaggle …`.
- **External APIs (Meta, NVIDIA, Grok, Gemini keys from other entries):** not used. See section 1.

## 7. Acceptance conditions

- [ ] The fork has been submitted unchanged, with its public score and run time logged on #88.
- [ ] The local test exists, the leakage check printed 0 overlapping prompts and 0 overlapping texts, and its size is reported.
- [ ] The fork's local score and confusion table have been posted on #88.
- [ ] Four specialists are trained, each with its within-family local accuracy reported.
- [ ] The final notebook runs in under 8 hours on Kaggle, measured.
- [ ] The fallback works: with the specialist weights removed, the notebook still writes a valid submission.
- [ ] Every kept change shows its local gain and its public gain averaged over 2 submissions, with the 0.012 noise stated.
- [ ] The notebook credits every public notebook and dataset it uses.
- [ ] GPU hours used each week are logged on #88.

## 8. Demo plan

None. Kaggle scores the notebook. Each result post on #88 states the impact: score against the fork, from the same hidden test.

## 9. Jannet's check (12-07)

Jannet explained the plan back in the discussion session. Gaps found and fixed:

1. **Why not trust the public board alone?** Jannet's answer was right. Fixed: it's the public *notebooks'* settings that were tuned to the public board, and identical code varies by up to 0.012. The finals are one submission best on the local test and one best on the public board.
2. **What a sibling specialist does.** Right. Fixed: 4 families have siblings, not 5, because Qwen and Kimi have one model each. The order is that the stack picks the family first, then the specialist picks the sibling.
3. **The one-per-prompt rule.** Right. Fixed: the rule doesn't say which one moves. The passage whose second-best guess is strongest moves, to that second guess.
4. **The "before" number.** Fixed: 0.730 is the public notebook's score. Our "before" is what we score submitting the fork ourselves. The keep rule needs both a local gain and a public gain above about 0.012 over 2 submissions.

Jannet's questions, answered: other model APIs (section 1) and training on Colab or locally (section 1; the laptop has no NVIDIA GPU).

**Signed off:** Jannet, 2026-12-07.

## 10. The build prompt

> You are the **build session** for Kaggle's **Name That LLM** (tracking issue JannetEkka/DSProjects#88). Read `hackathons/name-that-llm/design.md` first; it is signed off and is the spec. Final deadline **Jan 13, 23:59 UTC (Jan 14, 05:29 IST)**.
>
> Rules: no own money (Kaggle's free GPU quota and free Model Proxy only); never reuse another entry's key — use `KAGGLE_NTL_API_TOKEN` via `KAGGLE_API_TOKEN="$KAGGLE_NTL_API_TOKEN" kaggle …`, and if it's missing, stop and ask Jannet; every repo change goes through a PR for Jannet, never push to main; explain each step to Jannet in plain words, because she wants to understand everything we build.
>
> Work in the order of section 5. After each step, comment on #88 with the measured numbers (local score, public score if submitted, run time, GPU hours used) and tick the matching box in section 7.
>
> 1. Fork https://www.kaggle.com/code/ozertuu/0-730-residual-sibling-gating-pb115-hybrid. If a newer public notebook scores higher, tell Jannet and pick with her. Submit it unchanged once and log the score and run time.
> 2. Build the local test (prompt-held-out, 2 passages per prompt, leakage check by `prompt_id` and text hash) and score the fork on it. Post the confusion table.
> 3. Train one specialist per family with siblings (Claude 5, GPT 5, Gemini 4, GLM 2) on the open pool minus the local test's prompts. Size each by measured inference time so the final notebook stays under 8 hours.
> 4. Blend inside each family with weight `w` chosen on the local test only. Add the time guard and the fallback to the fork's answer.
> 5. Submit twice. Keep a change only if it beats the fork locally and by more than ~0.012 on the public board, averaged over 2 submissions.
> 6. Iterate on the worst sibling pair. Before the deadline, give Jannet the two candidates for the finals (best on the local test, best on the public board) with their numbers; she chooses.
>
> Model judgment vs rules: the models give probabilities; the code decides the family, the blend weight, the one-per-prompt adjustment and the time guard. Credit every public notebook and dataset in the notebook.
