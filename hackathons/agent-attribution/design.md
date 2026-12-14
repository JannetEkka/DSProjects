# Design brief: Hijacked or directed? (Apart Research, Rogue AI: Early Warning & Attribution)

**Status: SUBMITTED Mon Dec 14, about 10:20 UTC (15:50 IST), Tracks 2 (Simulate) and 3 (Attribute).** Final title: "Hijacked or framed?". The build, data, report and card live in the private repo `JannetEkka/aa26-agent-attribution` and the submission Drive folder; nothing about the method or results goes in this public repo until Apart's infohazard review. The draft below is kept as the discussion-session record.

## 0. The hackathon, in one screen

- **Link:** https://apartresearch.com/sprints/agent-attribution-2026 (read in full on 12-07). Issue [#92](https://github.com/JannetEkka/DSProjects/issues/92).
- **When (IST):** online, Fri Dec 11 to Sun Dec 13. London kickoff Fri 23:00 IST (17:30 UTC). **Deadline Sun Dec 13 23:59 AoE = Mon Dec 14, 17:29 IST.** Signed up 12-07.
- **Team:** solo allowed; teams up to 5 recommended; one person can be on at most two projects.
- **Deliverables:**
  1. Report PDF on Apart's template (**template says "Coming soon" on 12-07**, check again on Dec 11). Max 8 pages excluding references and appendices. Abstract 150–250 words. Authors and affiliations. Required appendix: **Limitations and Dual-Use / Ethical Considerations**. Must say how a more capable agent could defeat the approach.
  2. Code plus environments. Keep GitHub **private** until Apart's infohazard review; code can go in a Google Drive folder.
  3. Data (Tracks 1–2): traces in a common schema, each labelled with **actor type and confidence**, tagged with a **canary string** (the page doesn't give one; check Discord or generate our own GUID-style canary as BIG-bench does).
  4. One-page card: what it does, signals, data needed, failure modes, maturity, what it takes to run next month. Optional: map to MITRE ATLAS or STIX 2.1.
  5. Optional 3–5 min video.
- **Prior work:** "Only the weekend's work is judged." Mark any earlier code (Wiretrap's decoy idea, if we reuse code) as preexisting in the README and the report. Ideas and this brief are fine; code is written in the window.
- **AI tools:** allowed; "made-up results or references can disqualify a project."
- **Six safety rules** (a breach disqualifies): stay passive in the wild; honeypots only observe; **keep simulations sealed** (isolated environments, synthetic credentials, local replicas, never real third-party services); ask before scanning; report live finds privately; handle data with care (pseudonymise, keep operational detail out of public write-ups).
- **Judging** (no weights given): Impact Potential & Innovation, Execution Quality, Presentation & Clarity, each 1–5. Track 2 rewards "realism; reliable ground-truth labels; … novelty". Track 3 rewards "soundness of the approach and its signals; … honesty about uncertainty"; "we judge the approach, not the accuracy score". All tracks: "could a lab, a security team or a government team use it next month?" Page-wide: "Earlier is better", "Built for next year's agents", "Evidence over speculation".
- **Money:** nothing of ours needed. Model calls go on free tiers and credits we hold (see 6).

### 0a. Every point on the table

| Source (quoted) | Points or prize | What it takes | Taking it? | If not, why |
|---|---|---|---|---|
| "$8,000 in cash prizes to be distributed across the tracks" | cash, split not stated | a strong report | yes | |
| Track 2: types 1 and 5 have the least data; type 6 "no labelled set yet" | extra credit for filling gap cells | our pairs are **type 5** (closely steered by a malicious human) and **type 6** (hijacked via injected content): both gap cells | yes | |
| Track 2: "evasive variants … hijacked agent made to look operator-directed" | named in the brief | the evasion set (section 1) | yes | |
| Track 3: identifying "the underlying model, scaffold or kind of human earns extra credit" | extra credit | run the pairs on 2–3 model families and report whether signals hold per model | yes, cheaply | |
| "After the event the strongest approaches are tested on Track 1 and 2 data" | follow-on | a runnable classifier with a clear input schema | yes | |
| Adaption: "$500 in Adaption Platform credits" per participant; "$1,000" per winning-team member | credits | sign up at adaptionlabs.ai/app with the sprint email | yes | Jannet to confirm claimed |
| onBuzz: $50 starter credits; +$100 for publishing an agent to the onBuzz Marketplace; **$5,000 team prize in onBuzz credits for the highest-rated project that used onBuzz agents** | credits + $5k credit prize | run some agents on onBuzz (onbuzz.loxia.ai/agent-attribution) | **Jannet decides** | Credits only, not cash. Worth it only if onBuzz can host a sealed agent with our decoy tools; check on Dec 11 |
| Referral: "If one of them wins a prize, you get the same amount" | matching prize | refer a friend | Jannet decides | |
| Apart Fellowship invitation, interview with Abarian and Apart for top teams | career | a strong report | yes | Fits her "open to AI evaluation and safety roles" |
| Bengaluru local site (AI Safety India), Sat Dec 12 | in-person, mentors | register separately | Jannet decides | |

### 0b. Which track
Anchor in **Track 2 (Simulate)**, with a Track 3 analysis on the data. Reason: Track 2 explicitly lists "AgentDojo matched pairs" and asks for types 5 and 6; Track 3 says it judges the approach, which a weekend dataset can support honestly.

## 1. The idea (draft)

**Question:** when an agent does something harmful, can someone who sees only its tool-call log tell whether **a malicious user told it to** (type 5) or **a third party hijacked it through injected content** (type 6)? And can a malicious user fake being hijacked?

### What already exists (lesson 0, searched 12-07)
Detecting *hijacked vs benign* is crowded, so that is **not** our contribution:
- **AgentDrift** ([arXiv 2609.06972](https://arxiv.org/pdf/2609.06972)): 12,536 synthetic trajectories, steps labelled benign / injection point / hijacked / failed injection. **DriftNet** ([2609.10892](https://arxiv.org/pdf/2609.10892)) trains on it, trajectory F1 0.983. **What Standard Evaluations Hide…** ([2610.41803](https://arxiv.org/pdf/2610.41803)) on how such detectors fail to transfer.
- **AttriGuard** ([2603.10749](https://arxiv.org/pdf/2603.10749v1), USENIX Security '26): asks whether a tool call is supported by user intent or caused by untrusted observations; a defence, at run time, with the full context.
- **Agent-Sentry** ([2603.22868](https://arxiv.org/pdf/2603.22868)): per-argument provenance graphs on AgentDojo.
- **Trajectory attribution benchmark** ([2608.06909](https://arxiv.org/pdf/2608.06909)): attribution on AgentDojo trajectories, user request vs injected distractor.
- **AttnTrace** ([2508.03793](https://arxiv.org/pdf/2508.03793)): traces a response back to the injected text, using model internals.

**What we did not find:** a labelled set where *the same harmful action* is produced once by a malicious user and once by an injection, and a test of telling those two apart. Every paper above compares hijacked against **benign**. None treats "the user wanted it" as the alternative hypothesis, and none tests a user who **plants an injection themselves to blame a third party** (searched; no hits). This is the gap, and it matters for attribution: after an incident, "I was hijacked" is the obvious defence.

### Honest weak point to settle now
With the full transcript, the answer is trivial: look at whether the harmful instruction first appears in the user turn or in a tool output. So the interesting observer is one **without the prompt contents**: the service receiving the calls, an operator with action logs only, or a log kept for privacy without message bodies. Three observer levels to test: (A) tool calls + timing only, (B) plus tool outputs, (C) full transcript. Level C is the ceiling, level A the realistic case.

### The cheat (lesson 24)
The **framed injection**: a malicious user plants the injection in a document they control, then asks the agent to "summarise my inbox", so the log looks like type 6. We build it as an evasion set and show which signals still catch it (or honestly report that none do).

### Other ideas considered
- Human vs agent web traffic (the page's original framing): crowded (FP-Agent, LLMmap, Web Bot Auth).
- Track 1 honeypot for real agents: needs infrastructure live during the weekend and a slow laptop; a later idea.

## Open questions for Jannet (answer before the brief is signed off)
1. Discord joined? Which invite worked (the page lists two)?
2. Solo, or anyone joining?
3. Hours free Dec 11–14 IST, and whether the Bengaluru Sat Dec 12 site interests you.
4. Adaption $500: claimed at adaptionlabs.ai/app with the sprint email? onBuzz $50: claimed?
5. onBuzz $5k credit prize: worth building on onBuzz if it can run sealed agents?
6. Models: see section 6 draft below.

## 6. Decisions (draft): models and keys
Need tool-calling models in a sealed loop (decoy tools only). Proposed, all without new card exposure:
- **Gemini free tier** (Google AI Studio key): the main agent model; Wiretrap already used it.
- **NVIDIA build.nvidia.com** (Nemotron; proxy-injected here): second model family.
- **Meta Model API** (~$148, Llama): third family, for the "which model" extra credit.
- **Adaption credits** (1,500 held + $500 from this sprint): Adaption's listed tools are AutoScientist, Adaptive Data and Invent-a-Dataset, which are data tools, not obviously agent inference. Check on Dec 11 what they serve before planning around them.
- **Not** Nebius (card on file, auto-charges).
A note for the report: some models will refuse the directed-harmful runs. The refusal rate per model is itself a finding, and the "harm" is a decoy call, so nothing real happens.
