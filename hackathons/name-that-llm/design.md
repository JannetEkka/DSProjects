# Design brief v3: Name That LLM (Kaggle)

Tracking issue: [#88](https://github.com/JannetEkka/DSProjects/issues/88). Discussion session: https://claude.ai/code/session_016VDQoncS4SPy7aMbxqTJ34. Template: [../prep/design-brief-template.md](../prep/design-brief-template.md), adapted for a Kaggle code competition: the "result a judge sees" is the leaderboard score, and there's no demo.

## History: why this is v3
- **v1 (signed off 12-07): sibling specialists.** Stopped on 12-10:
  - The account has 6 GPU hours a week, not about 30.
  - The same idea was tried publicly on the same stack the day after sign-off, and it didn't move the score ([766139](https://www.kaggle.com/competitions/name-that-llm/discussion/766139)).
- **v2 (drafted 12-10, never signed off): imitators.** These are small language models fine-tuned to write like one closed model each. Jannet picked this lever on 12-10.
  - **Withdrawn on 12-20, after re-checking the forum before any build:**
    - **The idea was already public.** The ATLAS part of the public stack is an imitator: a frozen Qwen3 base with one adapter and one control token per label, which scores each passage under each label. It has been in public notebooks since October. On 12-10 we took it for a plain classifier without opening its code. That was our mistake.
    - **A GPT imitator went public on 12-11** (`sanpier/ntl-classlm-gpt4`).
    - **Others then ran our pilot, and it failed on the board** ([769677](https://www.kaggle.com/competitions/name-that-llm/discussion/769677)):
      - A Gemini imitator on the same recipe scored 0.640 alone on the four Gemini models, against 0.692 for the stack, and adding it cost −0.006.
      - An imitator for all 18 labels gained +0.014 offline but scored −0.002 to −0.006 on the board.
    - **We dropped the TPU pilot**, because it would have re-measured a known negative result.

## 0. The competition, in one screen

- **Link:** https://www.kaggle.com/competitions/name-that-llm
- **Deadlines:**
  - Team merges close **Jan 6, 23:59 UTC** (Jan 7, 05:29 IST), the same as the entry deadline (Kaggle API).
  - Final submission: **Jan 13, 23:59 UTC** (Jan 14, 05:29 IST), per the Timeline page.
- **Task:** name which of **18 models** wrote each passage. Metric: balanced accuracy, which is each model's recall averaged over the 18 models.
- **Rules that shape the design:**
  - The notebook runs with internet off, on 2×T4, in 9 hours or less.
  - 5 submissions a day, and 2 finals.
  - Free public data and models are allowed.
  - The Kaggle Model Proxy is not for training data (host ruling, [752084](https://www.kaggle.com/competitions/name-that-llm/discussion/752084)).
- **Prize:** 10 × $5,000.
- **Money:** none of our own. Everything below uses Kaggle's free quota.

### 0a. Every point on the table

| Source | Prize | What it takes | Taking it? |
|---|---|---|---|
| Final private leaderboard, places 1–10 | $5,000 each (a team splits its prize) | Private balanced accuracy in the top 10 | Yes (Jannet: "we keep trying to find ways to get 80+") |

### 0b. Where the field is (Kaggle API, 12-20 14:10 UTC)

- **The board:** 10,569 teams.
  - 1st is **0.844** (NguyenThanhNhan, in 30 submissions).
  - **10th is 0.826.**
  - 24 teams are at 0.80 or above, and 1,341 at 0.75 or above.
- **Us:** 0.722, rank 3,844.
  - This is the unchanged fork of ozertuu's notebook, submitted on 12-10.
  - Its title said 0.730. Why it scored 0.008 lower is unknown; possibly a time-limit fallback or run-to-run spread.
- **Best public notebooks: 0.754–0.755** since 12-18:
  - [kozykappa](https://www.kaggle.com/code/kozykappa/lb-0-754-ntl-qwen3-8-27b-nf4-weight-2-20), built on Paysis's 0.752, which added the public Qwen3.8-27B reader.
  - [wellkilo's 0.755](https://www.kaggle.com/code/wellkilo/lb-0-755-name-that-llm-cross-family-atlas), which adds one cross-family pass and recovery from timeouts.
- **What each part of the public pipeline is worth on the board.** These are switch-off tests on the 0.744 version ([769677](https://www.kaggle.com/competitions/name-that-llm/discussion/769677)):

| Part switched off | Board change |
|---|---|
| GLM-5.3 / GLM-5.3-Flash likelihood (the real writers' own weights) | **−0.048** |
| Kimi-K3 likelihood (the real writer's own weights) | −0.009 |
| ATLAS imitators | −0.009 |
| GPT imitator (class-tagged LM) | −0.007 |

- **Additions that didn't work on the board:**
  - Imitators (see History).
  - A different-lineage 14B reader: −0.003 ([769677](https://www.kaggle.com/competitions/name-that-llm/discussion/769677)).
  - A Gemini 3.7/3.8 pair ranker: AUC 0.568, against 0.708 for the pipeline ([767293](https://www.kaggle.com/competitions/name-that-llm/discussion/767293)).
  - 44,000 passages bought from first-party APIs and matched to the host prompts. A reader trained on them scored 0.670 alone and added nothing to the stack ([769877](https://www.kaggle.com/competitions/name-that-llm/discussion/769877)).
- **Noise:**
  - Identical code varies by about ±0.002, sometimes by 0.006.
  - One public score has a standard deviation of about 0.010–0.012.
  - Public and private scores differ by up to about 0.02–0.026 in 9 of 10 simulated splits ([769318](https://www.kaggle.com/competitions/name-that-llm/discussion/769318)).

## 1. The idea

**One sentence:** start from the best public notebook (0.755), then add the one proven kind of signal it still lacks. That's the likelihood under **Qwen3.8-Max's own weights**, measured honestly and kept only if it wins on the board.

**Why this, with evidence:**
- **Reading a passage with the real writer's own weights is the strongest signal measured in this competition.**
  - GLM is worth 0.048 on the board and Kimi 0.009 (table above).
  - On train, GLM's likelihood separates glm-5.3 from glm-5.3-flash **90%** of the time, against **52%** for text features (our check, 12-10, on the public [lumibee/ntl-prefixb-full-115](https://www.kaggle.com/datasets/lumibee/ntl-prefixb-full-115) features).
- **Four labels have open weights: GLM-5.3, GLM-5.3-Flash, Kimi-K3 and Qwen3.8-Max.** The public 0.754/0.755 notebooks read the first three; their attached inputs are GLM int4, GLM IQ3 segments and Kimi INT3. **They don't read Qwen3.8-Max.**
  - Qwen3.8-Max's weights are public as **Qwen3.8-2.4T-A95B**, under the "Qwen3.8-Max License".
  - A 4-bit build for **"2×T4 likelihood scoring"** has been on Kaggle since 12-04: [tarunnn123/qwen3-8-2-4t-a95b-int4](https://www.kaggle.com/models/tarunnn123/qwen3-8-2-4t-a95b-int4). It's 1,597 GB in 11 parts, and its log-probability correlation with the FP8 release is 0.9992.
- **The top teams appear to use the real writers of every open-weight label.** That's an inference, not something they published:
  - The Kimi-K3 build for T4 is by andy2709, the member of the **#1** team.
  - A member of the **#2** team mirrored the Qwen3.8-Max FP8 weights (`menidavidgottesman/qwen3-8-2-4t-a95b-fp8`).
  - A 0.737 team lists Qwen3.8-Max likelihood features in its pipeline but didn't publish what they add ([766982](https://www.kaggle.com/competitions/name-that-llm/discussion/766982)).

**What we don't know:** how much Qwen-Max adds. By analogy with Kimi, which also covers one label, we'd expect about +0.005 to +0.01, but nothing has measured it. The gate in section 2 measures it before any board time.

**Honest odds:**
- Forking 0.755 should move us from 0.722 to about 0.754 (rank ~3,844 → ~1,300 of 10,569).
- Qwen-Max might add about +0.005 to +0.01.
- The top 10 needs about **0.826**, roughly +0.07 above anything public. No published lever closes that.
- The only route we can see to a jump that size is **merging with stronger teams** (section 6, Jannet's decision before Jan 6). A working Qwen-Max stage would make us a more useful partner.

**Considered and not picked:**
- Imitators (History).
- Another reader (every public test of adding one was flat or negative).
- Generating data (needs money; the Proxy is ruled out; 44,000 paid passages didn't help).
- Test-time grouping and pseudo-labels (negative in several threads).
- Likelihood under open models that aren't labels: Gemma-4-12B and Qwen3.8-27B lost −0.002 to −0.007 ([767293](https://www.kaggle.com/competitions/name-that-llm/discussion/767293)).

### 1a. The framing (adapted: a leaderboard has no end user)
- **Measured comparison:** board score of our notebook against the unchanged 0.755 fork, two submissions each.
- **Real data:** competition data, public models and the public open pool.
- **The cheat it refuses: leakage.** The Qwen-Max head is fitted on train with prompt-grouped folds, and the gate uses nested folds, so no passage scores itself.
- **End-to-end number:** the scoring run's time against 9 hours. The fork's timeout recovery must not fire because of our stage.

## 2. The measured comparison (decided before building)

1. **Fork:**
   - Submit wellkilo's 0.755 notebook unchanged, twice.
   - That's our new base. If it lands well below 0.754, find out why before going on (inputs, timeouts).
2. **Qwen-Max gate (offline, before any board time):**
   - Score the 2,699 train passages with Qwen3.8-Max. This takes one GPU session, out of the 6 hours of quota that reset on 12-26.
   - **Features**, like the public GLM and Kimi stages: mean, tail mean, 10th percentile and moments of the token log-probabilities, each minus the same under a reference model.
   - **The fusion.** Keep a public stack's out-of-fold log-probabilities fixed and add Qwen-Max evidence only in the qwen3.8-max column, plus where it competes with kimi-k3 or gpt-5.5. This is the offset fusion of [767293](https://www.kaggle.com/competitions/name-that-llm/discussion/767293). For the stack's out-of-fold predictions on train we can use `tbn12321/ntl-stack-oof` or Siddhant's released files.
   - **Go** if nested prompt-grouped CV gains **+0.004 or more**, with the interval above 0. For comparison, Kimi's fusion gained +0.006 in CV (0.7243 → 0.7302) and +0.007 on the board.
   - **Also reported:** qwen3.8-max's own-label AUC, and whether Qwen-Max features separate GPT, Gemini or Claude siblings. This mirrors our 12-10 GLM check.
3. **Board:**
   - Our notebook against the fork, two submissions each.
   - Keep the change only if it wins on average by more than 0.003. Offline results misled for additions in every public report, so the board decides.

## 3. What we see first

A table on #88 after each step: the fork's two scores; the gate (CV gain, interval, Qwen AUC); then each board pair, with run time and quota used.

## 4. Architecture

```
SUBMISSION NOTEBOOK (2×T4, internet off, ≤ 9 h) = wellkilo's 0.755, unchanged, plus one stage
  readers (incl. Qwen3.8-27B NF4) ─► stacker ─► GLM-5.3 / Flash fusion ─► Kimi-K3 fusion
        ─► [NEW] Qwen3.8-Max fusion, on candidate rows only (qwen3.8-max in top 3, nearest a label change first)
        ─► ATLAS family passes ─► cross-family pass ─► argmax
  time: the new stage gets a fixed budget. Room comes from reading only the Kimi candidates nearest a
        label change (half of them cost −0.0001 in 767293), and from the deadline logic already in the fork.
```

**Model judgment vs fixed rules:**
- **The models** give probabilities and likelihoods.
- **The code decides:**
  - which rows Qwen-Max reads (candidates, ordered by closeness to a label change);
  - the fusion weights (fitted on train, nested);
  - the time budget;
  - the fallback: if the stage fails or runs out of time, the fork's answer is kept.

**How Qwen-Max runs on 2×T4:** layer by layer, streaming each layer's weights from disk while all candidate passages go through it. This is the method the public Kimi INT3 and GLM int4 readers use. Siddhant's released `name-that-llm-pipeline-code` and the model card's loader show how.
- **Time estimate (not measured):** Kimi INT3 (1.19 TB) takes about 2,400 s a pass, so Qwen-Max (1.6 TB) should take roughly 3,200 s plus compute.
- **Measure it first** on 200 train rows.

## 5. The flow, step by step

1. **Fork and submit.** Fork wellkilo's 0.755 (pin the scored version, not "latest"), submit twice, and post both scores.
2. **Score train with Qwen-Max** in one GPU session (internet off, the 11 model parts attached).
   - Timing first, on 200 rows.
   - Then all 2,699 rows, or the candidate rows if time is short.
   - Save the per-token statistics.
3. **Gate on CPU** (section 2). Post the numbers and go/stop on #88.
4. **If go:** add the stage to the fork, with a time guard and fallback. A light commit plus a timing check.
5. **Board:** ours and the fork, two submissions each.
6. **Merge window (to Jan 6):** report the measured result to Jannet for her merge decision (section 6).
7. **Finals by Jan 13:** two submissions that hold up under the ±0.02 public/private swing.
   - The best variant with two consistent public scores.
   - The most robust variant (fewest public-tuned knobs).
   - Jannet picks.

## 6. Decisions settled now, and the ones that are Jannet's

**Settled:**
- **One session:** the build runs in this discussion session after sign-off, not in a second session. Jannet asked on 12-20 for only one Name That LLM session, and the old build session was archived the same day.
- **Goal:** top 10. This brief maximises our final rank on the way.
- **Base:** wellkilo's 0.755 (it adds timeout recovery). Fallback base: kozykappa's 0.754.
- **New stage:** Qwen3.8-Max likelihood only. No imitators, no extra readers.
- **Gate:** +0.004 nested CV with the interval above 0, then a board win above 0.003 over two submissions each.
- **Compute:** Kaggle GPU quota (6 h a week, resets 12-26 00:00 UTC) for the train scoring and timing runs; light commits for submissions. Scoring runs are free (checked 12-10).
- **Keys:** only `KAGGLE_API_TOKEN="$KAGGLE_NTL_API_TOKEN" kaggle …`.
- **Licences:** credit every public notebook, model and dataset in the notebook. The Qwen-Max weights carry the Qwen3.8-Max License; the build checks that it allows this use before the first submission.

**Jannet's decisions:**
- **Sign-off:** merging this PR. Jannet chose not to do the explain-back (12-20: "I'm not answering. Keep writing on it").
- **Team merge (by Jan 6):** the only route we see to the jump the top 10 needs.
  - Teams in the forum asking for merges ([769877](https://www.kaggle.com/competitions/name-that-llm/discussion/769877) and replies):
    - Jacob Rudolph (0.752; 44,000 first-party passages and a 27B reader);
    - Eesh saxena (0.754; a Qwen3-14B reader);
    - Yuji (0.752).
  - A merge splits any prize within the team, and combined submissions must stay under the limit.
  - We'd offer the Qwen-Max stage if the gate passes.

## 7. Acceptance conditions

- [ ] Fork submitted twice; both scores and the scored version id posted on #88.
- [ ] Qwen-Max timing on 200 train rows posted; full train scoring done within one session.
- [ ] Gate table posted: CV gain, interval, own-label AUC, sibling check; go/stop recorded.
- [ ] (If go) stage added with time guard and fallback; removing the Qwen-Max inputs still gives a valid submission.
- [ ] Board pairs posted, with the difference against the noise.
- [ ] Quota used logged each week; licence check recorded before the first Qwen-Max submission.
- [ ] Finals chosen by Jannet before Jan 13, 23:59 UTC.

## 8. Demo plan

None. Each result post on #88 states the impact as the board score against the fork.

## 9. Jannet's check

- 12-10: Jannet chose the imitator lever ("go with imitators").
- 12-20: Jannet declined the explain-back ("I'm not answering. Keep writing on it").
- This brief then replaced imitators, because the evidence above shows them already public and negative when added.
- **Signed off:** by merging this PR (pending).

## 10. The build prompt

> You are the **build session** for Kaggle's **Name That LLM** (tracking issue JannetEkka/DSProjects#88). Read `hackathons/name-that-llm/design.md` (v3) first; it is the spec. Team merges close **Jan 6, 23:59 UTC**; the final deadline is **Jan 13, 23:59 UTC**.
>
> Rules: no own money (Kaggle's free quota only; the Model Proxy is not used for training data); only this entry's key, `KAGGLE_API_TOKEN="$KAGGLE_NTL_API_TOKEN" kaggle …`; every repo change through a PR for Jannet, never push to main; explain each step to Jannet in plain words. Every GitHub comment ends with `---\n_Generated by [Claude Code](https://claude.ai/code)_`.
>
> 1. Fork https://www.kaggle.com/code/wellkilo/lb-0-755-name-that-llm-cross-family-atlas at its scored version (not "latest"; compare with the version that shows the score), keep it private, submit it twice, and post both scores on #88. Keep a watcher running until each score arrives.
> 2. In one GPU session (internet off), score the 2,699 train passages with Qwen3.8-Max from `tarunnn123/qwen3-8-2-4t-a95b-int4` (attach all 11 parts), layer by layer as in Siddhant's released Kimi/GLM readers (`siddhantrajhans/name-that-llm-pipeline-code`). Time 200 rows first and post the timing. Save per-token statistics.
> 3. On CPU, build the features, fit the offset fusion against a public stack OOF with nested prompt-grouped folds, and run the gate in section 2. Post the gate table and go/stop on #88, then stop for Jannet.
>
> Only after Jannet's go: steps 4–7 of section 5.
>
> Model judgment vs rules: the models give probabilities; the code decides which rows Qwen-Max reads, the fusion weights (fitted on train), the time budget and the fallback.
