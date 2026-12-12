# Notes for Claude sessions in this repo

## Jannet's machine

This laptop is Jannet's only setup. Check every project and hackathon requirement against it before planning around local installs. Recorded 2026-10-20 from Jannet's screenshots.

- **Windows** laptop, **16 GB RAM, of which 13.8 GB is usable** (the rest is reserved for the integrated GPU). On 10-20, 12.1 GB was already in use after 5 days without a restart, so restart before heavy work.
- **CPU: AMD Ryzen 5 7520U**, 4 cores, 8 logical processors, virtualization enabled.
- **Graphics: AMD Radeon 610M, integrated, 2 GB.** Task Manager shows only GPU 0; there is no dedicated GPU.
- **C: (Windows-SSD), 274 GB.** About 10 GB free on 10-20; on 10-21 Jannet freed 20 GB and moved Downloads to `D:\Downloads`. C: still fills up easily, so put large installs, Docker's disk image, WSL distros, datasets and models on D:.
- **D: (New Volume), 199 GB.** On 10-21, after the moves: C: 33.8 GB free, D: 128 GB free.
- **Installed:** Docker Desktop 4.96.0 (Engine 29.9.1, Compose v5.6.0), updated 10-21. Its disk image was moved to D:, WSL integration is on for Ubuntu, and `hello-world` ran from Ubuntu. `%USERPROFILE%\.wslconfig` caps WSL at 7 GB of memory with 6 GB of swap on `D:\WSL\swap.vhdx`. Ubuntu is the default WSL distro.
- **Installed:** Zetaris (hackathon build 2.4.3.1) in Ubuntu at `~/zetaris-platform`, started 10-21. Its containers are postgres, driver, api and ui, all healthy; init and bootstrap exited 0. There's no ai-datasteward container. `./verify.sh` passed 9/9 on 10-21. Sign in at `localhost:3000` with the admin **email** (the org name fails with "Not Allowed"). Seeded Lightning databases: `NY_TAXI` and `TPCDS_DB` (39 tables). API keys live under Management → API Tokens. Ports: UI on 3000, REST API on 8888, JDBC on 10000. Preflight passed with one warning (WSL has 7 GB, under the recommended 8). Run `docker compose stop` / `docker compose start` from that folder. **Never** run `docker compose down -v` or prune images: the first pull of about 4 GB took about 3.5 hours.
- **Internet is slow:** about 4 GB of images took about 3.5 hours (10-21). Don't plan on big downloads during a deadline; start them early or avoid them.
- **Browser downloads still land in `C:\Users\janne\Downloads`** (10-21), not D:. Chrome's download location hasn't been changed yet.
- **Installed:** WSL 3.0.3 with **Ubuntu at `D:\WSL\Ubuntu`** (10-21), Linux user `planejane`. Jannet has sticky keys, so for passwords prefer pasting from Notepad over typing blind. A forgotten Linux password can be reset from PowerShell with `wsl -d Ubuntu -u root passwd planejane`.
- **Installed:** Cursor (on C:, 10-22; signed in, GitHub not connected yet). It opens in the agent view; the "IDE" button at the top right opens the editor with the file list. The hackathon's Cursor credit isn't claimed yet. Node.js LTS (npm 11.19) and Git for Windows were installed with winget on 10-22. **sql-noir is cloned at `D:\code\sql-noir`**, `npm install` is done, and `.env` was copied from `.env.example` but its two keys aren't filled in yet. To edit it: `notepad .env` in Cursor's terminal.
- **Claude usage:** Jannet's weekly limit resets **Mondays at 17:30 IST**. On 10-22 it was at 84%, so Jannet paused the Open Agent work until Mon Oct 26 after 17:30 IST.
- **Installed:** Meterless Nightshift, Windows edition (10-20). It runs on the 610M and serves the OpenAI-compatible runtime at `http://127.0.0.1:8088/v1`. It downloaded about 3.8 GB of local models (Llama 3.2 3B and others) into `%LOCALAPPDATA%` on C:. Two NVIDIA cloud lanes are set up (Nemotron 3.5 Lightning 30B, Nemotron 3 Super 120B), and a PowerShell request through the runtime was answered by NVIDIA on 10-20. While it ran, the laptop hit cpu 96%, mem 94% and "thermal hot", so quit Nightshift when it isn't needed.

What this means when planning:

- Anything that needs a dedicated or NVIDIA GPU on the laptop is out: CUDA and local LLMs beyond small ones (Nightshift runs Llama 3.2 3B locally). Prefer free cloud endpoints, such as NVIDIA's build.nvidia.com models through Nightshift.
- Docker runs through WSL 2. With 13.8 GB usable, a container stack that wants 8 GB leaves about 6 GB for Windows, an editor, a browser and screen recording. Cap WSL's memory and stop containers when they aren't in use.
- Claude works in cloud sessions and cannot reach the laptop's `localhost`. Anything that must run locally is a step Jannet does, so say exactly what to run and what output to send back, and never ask for keys in chat.

## Writing rule: always state the impact (Jannet, 10-31)

This applies to every repo, project, hackathon entry, README, submission form, pitch, post and anything written in Jannet's voice. Say what changes for whom because of the work, not only what it does or how fast it ran. "297 seconds, 76 requests, 4 proposals" is a description; impact says what that makes possible, for whom, and compared with what.

- Every impact claim rests on a measurement from our own run or a source we cite. Give the number, where it came from, and what it is compared with.
- **Never invent a baseline** ("matching takes weeks today") **or an improvement** ("10× faster") that nothing measured. If there's no measured baseline, say so plainly and say how it could be measured.
- A number with nothing to compare it to isn't an impact statement. Pair it with a sourced comparison, or with what it lets someone do that they couldn't before.

## Steps for outside tools: check the current docs first (Jannet, 12-10)

Before giving Jannet click-by-click steps for any outside service (Cloudflare, Google, GitHub, payment apps and the rest), read that service's current official docs page in the same session, and her screenshot if she sent one. Use the labels the docs use now, and say which doc you followed and when it was last updated. Dashboards change often: steps from memory for Cloudflare's token page were wrong on 12-10. If the docs and her screen disagree, follow her screen and ask for the next screenshot.

## Discuss before building (Jannet, 11-08)

Jannet wants to understand everything we build. For every new hackathon entry, the first session is a **discussion session**: read the rules and the whole site, propose ideas against [hackathons/lessons.md](../hackathons/lessons.md) after **searching the web thoroughly for the same idea** (GitHub, app stores, Product Hunt, Devpost, the sponsor's marketplace; lessons 0: name the closest project with a link, and drop any idea that already exists), and explain the architecture and flow until Jannet can explain them back. It ends with a signed-off design brief (`hackathons/<entry>/design.md`, from [the template](../hackathons/prep/design-brief-template.md)). No build code before sign-off.

**Points and framing come first (Jannet, 11-19, after IEEE and GitLab didn't place):** the brief's **0a** lists every point and prize the rules offer, from bonus points to marketplace prizes, and we take each one unless Jannet signs off a reason not to. Its **1a** names one person and a sourced cost, the real project or data the demo runs on, the cheat the system refuses on screen, and one end-to-end number. The brief can't be signed off with either section empty, and its **8a** points check is done before every submission. See [lessons 21–25](../hackathons/lessons.md). A separate build session then starts from the brief's build prompt.

## UI/UX research before any demo UI (Jannet, 12-09)

Before building the page, app or demo a judge will see, for every hackathon entry and project: **research competitors and similar websites first**, then make our UI richer than a plain results page. Screenshot 8–12 real products in the space (the closest competitors plus best-in-class finance or dev-tool sites), write down the patterns worth taking (for example Ramp's live "agents at work" ticker, Upflow's invoice cards, Khatabook's red "you'll get ₹" per customer), and design from them: the product itself on the first screen, the agent visibly working (motion), a look that fits the subject, one accent colour that means something, a detail view with the evidence, and a layout that works on a phone. Show Jannet the direction and a screenshot before recording the demo. A list of debug cards is not a UI. Lesson 10 in [hackathons/lessons.md](../hackathons/lessons.md) has the rest.

## Hackathon rules and status

Decisions and Jannet's standing rules (no hackathon that needs our own money, and the rest) are in [hackathons/october-2026.md](../hackathons/october-2026.md). Progress for each entry is in its GitHub issue (label `hackathon`).

## Google Cloud (Jannet, 11-19)

The old no-GCP rule is gone. If an entry needs Google Cloud or its rules reward it (for example GitLab's +0.2 for deploying on Cloud Run, see lessons 21), tell Jannet at the start and she creates a project for that entry. A billing account needs a card: add its row to [hackathons/cards.md](../hackathons/cards.md) first and set a budget alert.

## Credits

Before an entry signs up for a new model API, host or tool, check [hackathons/credits.md](../hackathons/credits.md): free credits we already hold (Adaption Labs 1,500 unused, about $148 on Meta's API, the JigJoy Claude credit and others). Use them first, and update the balance there when you check it.

## Cards

Jannet's card must never bring a surprise bill. [hackathons/cards.md](../hackathons/cards.md) lists every account where Jannet's card is on file, how each one could charge it, and the next check. Whenever a session learns that a sign-up, trial, credit claim or top-up needs a card, or that a card was added, held, charged or removed, update that file in the same session, before anything is spent, and tell Jannet it's recorded. Hooks back this up: at session start they show the accounts and any check due within 7 days, and they flag any message that mentions a card or billing.

## Résumé facts Jannet has had to repeat (11-30)

- **SMT began at the OpenServ x HackerEarth 2025 hackathon (Feb 26 – Mar 17, 2025)** as the Smart Money Tracker agent, built on the OpenServ platform. It won **2 awards: Best General DeFAI Use Case, and External Web App runner-up**. Not Hack2skill. SMT dates from Feb 2025.
- **SMT was top 101 in Google Cloud Gen AI Academy APAC 2026, Cohort 2** (selected from thousands of prototypes; 141,000+ registered builders across 54,000+ organisations). SmartDesk was top 101 in Cohort 1.
- **Job résumés don't say "Founder".** Since Feb 2025 the honest entry is "Freelancer and Part-time Baker" (websites for small businesses, art and posters sold, hackathons, bakery and events; Jannet, 11-30). Awards keep their own section.
- The one job résumé is `_portfolio_src/build_resume_ats_docx.js`: one column, no tables, contact in the body (ATS checkers can't read Word headers or tables). Summary short; plain words in skills; no "not used yet" lists; the Oct–Nov hackathons are "my own Hacktoberfest" with no dates and no claimed wins.
- **Deloitte, exact (Jannet, 12-02):** QA intern, manual tester, **Jan 28 – Jul 26, 2019**, on the North Dakota government site (nd.gov), testing the citizen benefit services. Analyst (Test Automation Engineer) **Aug 12, 2019 – Jan 20, 2023**: Walmart's new site for farmers, the Sam's Club disaster recovery system, AT&T's shopping site on SAP Hybris, The Dental Supply Company's SAP Hybris site with her own automation scripts, HPE's CPQ site on Salesforce with automation; end-to-end, functional and non-functional testing. Older detail is in `interview-prep/01-inventory.md`: check it before writing work history.
- Other résumés to check before writing: Internship Studio ML intern, Bangalore, Jul–Aug 2024 (`projects/youtube-adview.md`); AutoKorrekt is Bangalore; the UT Austin PGP was online.
