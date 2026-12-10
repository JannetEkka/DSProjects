# Heisenbug Hunter

**Status:** idea, parked on 12-10. It was designed for the QNX Global Hackathon ([#87](https://github.com/JannetEkka/DSProjects/issues/87)), which Jannet dropped because her laptop doesn't have room for the QNX SDK. The idea doesn't depend on QNX: see "Where it can run" below.

**Why Jannet wants to keep it:** it connects her past role and the one she wants next, **from QA to agentic AI**. She was a test automation engineer at Deloitte for four years and lived with flaky suites. This idea puts agents to work on exactly that problem, with rules, not a model, deciding the verdict.

## The idea in one paragraph

A flaky test passes and fails at random with no code change, and most often timing causes it: two threads race, and which one wins depends on what else the machine was doing. Heisenbug Hunter turns "fails 1 run in 50" into "fails 20 out of 20 with this recipe". A recipe is an exact, repeatable interruption, for example "a priority-60 thread wakes 2.3 ms into the test and holds the CPU for 0.4 ms". A model explains the race and proposes a fix, a skeptic agent invents recipes to break that fix, and fixed rules decide whether the test is fixed. ("Heisenbug" is programmers' slang for a bug that disappears when you look at it.)

## Jannet's own story (12-10)

At Deloitte her automation scripts were flaky, mostly because page elements kept changing during continuous development, which made the scripts hard to maintain. That's a different cause from timing, so tell it honestly. What she knows first-hand is the cost: red builds that nobody trusts. Possible opening: *"At Deloitte I maintained automation suites that failed at random, and the team stopped trusting red builds. In real-time software the random failures come from timing, and nothing on screen shows you why."*

## How it works

1. **A real test suite**, not a demo app, for example libzmq or libuv.
2. **Interferer:** a small C program that reads a recipe (priority, start moment, length) and uses a timer to wake at exactly that moment and hold the CPU. Under strict-priority scheduling, the same recipe interrupts the same way every time.
3. **Runner:** starts the test, the interferer and a kernel trace together, and records pass or fail.
4. **Evidence checker** (fixed rules): reads the trace and checks that the interferer really interrupted the test's threads. If it didn't, the run doesn't count.
5. **Search** (fixed rules): plain reruns first, as the baseline. Then a sweep of recipes. When one fails, it narrows the recipe to the smallest that fails 20/20.
6. **Agents:**
   - **Diagnostician** (model): reads the test code, the recipe and the trace slice; explains the race in plain English and proposes a fix.
   - **Skeptic** (model): reads the fix and proposes new recipes aimed at breaking it.
   - **Judge** (fixed rules): accepts the fix only if the test passes 20/20 under every recipe, the Skeptic's included.
7. **Board**, the first screen, with one row per test:
   - 🟢 proven stable
   - 🔴 always fails (a real bug)
   - 🟠 flaky, with its recipe
   - ⚪ not proven: no run had a confirmed interruption, so the test can never be called stable. This is the cheat the system refuses on screen.

**Model vs rules:** models describe and propose; rules decide every label. A model never says "fixed".

**Measured comparison:** on the same suite, with the same number of runs, plain reruns against recipes. Report the number of flaky tests found and how many can be reproduced on demand.

## Where it can run

- **QNX** (the original plan): strict priority scheduling, `tracelogger` kernel traces, and QEMU instead of a board. It needs the QNX SDK, a free non-commercial licence, installed on the laptop. The licence forbids cloud use (clause 4.2.6) and sharing the myQNX password (4.6(l)).
- **Linux, without QNX:** Linux also offers strict-priority real-time scheduling (`SCHED_FIFO`, best on a `PREEMPT_RT` kernel) and kernel traces (`ftrace`, LTTng). So recipes work there too and need no SDK. A cloud session can build and test it. Re-check what's unique before using this version: on Linux, Shaker-style tools are the closest competition.
- **The Deloitte variant (UI automation):** flakiness from changing page elements is a different problem. "Self-healing locator" tools already exist (Healenium, which is open source, plus Testim and mabl, all from memory). Web-check them before proposing it.

## Prior art (checked 12-08)

- **Shaker** (Silva et al., ICSME 2020; Java and Android) runs tests under CPU and memory noise from stress-ng. In its study it found 95% of known flaky tests, against 37.5% for plain reruns. [Paper](https://damorim.github.io/publications/Silva_ETAL_ICSME20.pdf). A 2026 preprint [evaluates it on Python](https://arxiv.org/abs/2609.25528v1).
- **FlakeRake** (Rahman et al., ICST 2024; Java) inserts sleeps to reproduce timing-dependent failures. [Paper](https://www.jonbell.net/preprint/icst24-flakerake.pdf).
- **Small pytest tools** that perturb the environment, such as `gratycodes/flipfactor` and `Raintrrrreeeee/pytest-flaky-triage` on GitHub.
- **In the QNX hackathon:** none of the 849 QNX repos created Nov 1 – Dec 9, 2026 mentioned "flaky" (GitHub search, 12-08).
- **What's different:** exact, replayable interruptions proven by a kernel trace; agents whose verdict is decided by rules; and C/C++ suites of real embedded projects.

## Evidence that the problem is real

- **QNX's own published Fast-DDS test run** ([qnx-ports/build-files](https://github.com/qnx-ports/build-files), `ports/Fast-DDS/fdds.test.result`): 445 of 17,191 tests failed in a single run, 83 of them timeouts. A single run can't separate real bugs from timing.
- **Qt's QNX CI:** `tst_QEventLoop::processEvents` was reported "flaky 45 times last week" ([QTBUG-113447](https://bugreports-test.qt.io/browse/QTBUG-113447)).
- **Embedded industry:** a study found 1–3% of test cases failing intermittently ([Strandberg et al., 2020](https://www.researchgate.net/publication/343048145_Intermittently_failing_tests_in_the_embedded_systems_domain)).
- **Real suites with QNX build-and-test steps already written:** `qnx-ports/build-files` covers libzmq, libuv, mosquitto, dlt-daemon (automotive logging), lely-core (CANopen) and vsomeip (automotive SOME/IP).

## Before reusing it

Run lesson 0 again, since the web check is from 12-08. Read the new hackathon's rules. Then write a design brief from [the template](../prep/design-brief-template.md).
