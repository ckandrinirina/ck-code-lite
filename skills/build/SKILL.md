---
name: build
description: Use when a task from the ck-code-lite plan needs implementing end-to-end with tests, when a task left in progress needs finishing, when several independent tasks can be built at once in isolated worktrees, or when the remaining plan should run in dependency-ordered waves. Argument is an optional task ID such as T-03 (with `--quick` or `--full`), several IDs, `--group [name]` (one feature) or `--waves`, optionally with `--auto` to run to the end unasked; with no argument, picks interactively.
argument-hint: "[T-NN [--quick|--full] | T-NN T-NN … | --group [name] | --waves] [--auto]"
effort: high
allowed-tools: Bash(git status*) Bash(git diff*) Bash(git log*) Bash(git branch*) Bash(git rev-parse*) Bash(git checkout*) Bash(git switch*) Bash(git add*) Bash(git commit*) Bash(git merge*) Bash(git worktree*) Bash(cd*) Bash(ck-lite*) Bash(npm view*) Bash(pip index*) Bash(cargo search*) Bash(go list*) Bash(gem search*) Bash(npx -y ctx7*) WebSearch mcp__context7__resolve-library-id mcp__context7__query-docs mcp__plugin_context7_context7__resolve-library-id mcp__plugin_context7_context7__query-docs Skill
---

# Build — One Task, Test First

Implements a task from `_ck-code-lite/tasks/PLAN.md`: failing test, minimum code, cleanup, background QA,
manual sign-off, done. Four gates are non-negotiable and appear below in bold:
**clarify**, **RED**, **QA**, **manual test**.

**Two or more tasks** — two IDs, `--group`, `--waves`, `--auto`, or a batch answer at Phase 1 — run through
PARALLEL MODE: `Read` [parallel-mode.md](references/parallel-mode.md) and follow it in place of
Phases 2–7. Every gate above still applies there; under `--auto` the manual test is deferred
to a checklist in the final report, never dropped.

**A cosmetic `S` task takes the [QUICK ROUTE](#quick-route)** — the same gates, less ceremony.
**No test run ever opens a window in front of the user**
([background-tests.md](../../references/background-tests.md)), **and no suite is ever waited on**
([qa-lane.md](../../references/qa-lane.md)).

**A single task never gets a worktree.** Phases 2–7 run inline, in the checkout this skill was
invoked from, on a branch created in place. Isolation is cut only for tasks that run
concurrently ([worktree-policy.md](../../references/worktree-policy.md)).

**Every plan access goes through `ck-lite`** — never `Read` or `Edit` `_ck-code-lite/tasks/PLAN.md`
([plan-format.md](../../references/plan-format.md)). Every test, build and lint run goes
through `ck-lite-qa` ([tdd-cycle.md](../../references/tdd-cycle.md#running-tests)).

## INPUT

`$ARGUMENTS` is empty, one task ID, several task IDs, `--group [name]`, or `--waves` — any of
the last four optionally with `--auto`.

- **One `T-NN`** — Phases 1–7.
- **Two or more IDs, `--group`, or `--waves`** — PARALLEL MODE. `--group <name>` scopes the run
  to one feature: its tasks and the unfinished tasks they need, nothing else
  ([groups](../../references/plan-format.md#groups)). With no name it takes the feature
  `ck-lite groups --next` names — the one a bare `--auto` would — and still asks as usual. `--waves` is the whole plan. Both always
  orchestrate, even when one task remains: that wave is dispatched solo, never built inline here.
- **`--auto`** — PARALLEL MODE with no question until the run ends: every question takes its
  recommended default ([auto mode](references/parallel-mode.md#auto-mode----auto)). Alone it
  runs **one feature** — the same as `--group --auto` — never the whole plan; that is
  `--waves --auto`. With one ID it orchestrates that task solo, like `--waves`.
- **Empty** — the Phase 1 menu.
- **`--quick` / `--full`** (one `T-NN` only) — `--quick` asks for the [QUICK ROUTE](#quick-route),
  still subject to its eligibility check; `--full` never takes it. Without either, Phase 2.1
  decides.

## PHASE 0: PLUGIN GUARD

Plan markers: !`cd "$(git rev-parse --show-toplevel 2>/dev/null || pwd)" && ls -d _ck-code/tasks/VERSION.md tasks/VERSION.md _ck-code/docs/architecture docs/architecture _ck-code-lite/tasks/PLAN.md tasks/PLAN.md .ck-oneshot/PLAN.md 2>/dev/null | grep . || echo none`

A full ck-code project — a `VERSION.md` listed, or a `docs/architecture` listed with no
`PLAN.md` — is ck-code's, whose state ck-code-lite cannot read or keep in step.
[Redirect](../../references/plugin-redirect.md) before any read, write or command:

- `ck-code:build`, no argument, or `--auto` when the request carried it (ck-code's own `--auto`
  runs its next epic unattended) — a `T-NN`, `--waves`, `--quick` or `--full` is lite only, dropped (ck-code takes `--quick` with a story path alone)

Otherwise it is lite's. `tasks/PLAN.md` or `.ck-oneshot/PLAN.md` listed with no
`_ck-code-lite/tasks/PLAN.md` → [move it into `_ck-code-lite/`](../../references/layout.md)
first. Then continue.

## PHASE 1: TASK SELECTION

```bash
ck-lite open
```

One line per open task — `READY`, `wait(T-…)`, `doing`, `blocked` or `CORRUPT(…)` — then a
count line, and a `graduation:` line past 40 open tasks: relay it once, as a notice, and carry
on. No `_ck-code-lite/tasks/PLAN.md` → point at `/ck-code-lite:start` and stop. `open 0` → every task is
done; suggest `/ck-code-lite:start` to add more. A `CORRUPT` task is reported with
`ck-lite check`'s detail and never built: no `ck-lite` write touches it, so hand the user the
named lines to fix by hand in `_ck-code-lite/tasks/PLAN.md` (it is plain Markdown), then re-run.

- **An explicit `READY` ID** — continue.
- **An explicit `doing` ID** — a task left in progress: resume it. Phase 2.3 is skipped, and
  Phase 3 starts by running the task's tests — criteria already covered by a test stay as
  they are, RED applies to every criterion not yet covered.
- **An explicit ID waiting or blocked** — name what it waits on and stop. A `blocked` task was
  parked on purpose; `ck-lite set todo T-NN` unparks it — the user's call, never made here.
- **No argument** — a `doing` task is unfinished work and comes first:
  - **one `doing`, nothing else in progress** — announce it and resume it, no prompt
  - **several `doing`, or `doing` plus `READY`** — one `AskUserQuestion` of at most 4 options:
    `doing` tasks first (resume), then `READY` ones; any that do not fit are named in the
    question text with "pass the ID to pick it"
  - **no `doing`, one `READY`** — announce it and continue, no prompt
  - **no `doing`, several `READY`** — run `ck-lite groups` too, then one `AskUserQuestion`
    listing each ready task with size and title, plus **build feature `<groups --next>` in
    waves** (its open count and what it pulls) and **build the whole plan in waves**; trim the
    task options to fit 4. Either batch answer enters PARALLEL MODE (`--group <name>` or
    `--waves`).
  - **nothing `doing` or `READY`** — report each `todo` task with what it waits on, and each
    `blocked` one with `ck-lite set todo T-NN` as the way to unpark it.

## PHASE 2: CONTEXT AND BRANCH

### 2.1 Load context — one call

```bash
ck-lite context T-05
```

It prints `_ck-code-lite/docs/ARCHITECTURE.md`, the area docs whose paths the task's `files:` touch, and
the task's section. No `_ck-code-lite/docs/ARCHITECTURE.md` → point at `/ck-code-lite:start`, which writes
one for an existing plan, and stop. `## Commands` supplies every command used below. If it is
missing, resolve it now via [stack-commands.md](../../references/stack-commands.md) and write it into
`_ck-code-lite/docs/ARCHITECTURE.md`.

Then read the files in `files:` that already exist, plus the nearest existing test file —
its conventions govern the tests written in Phase 3. Anything beyond those — finding which
code the task touches when `files:` is empty or incomplete, callers, conventions — goes to one
`ck-code-lite:context-scout` dispatch (haiku, low effort); never search the codebase in this
context.

**Design — UI tasks only** ([§ UI task](../../references/design-system.md#ui-task)). The
`## Design` line `ck-lite context` printed (or `ls -d _ck-code-lite/docs/design-system _ck-code-lite/docs/design-brief.md`)
gives the state:

- **linked** → `Read` `_ck-code-lite/docs/design-system/index.md` and follow
  [§ Component lookup order](../../references/design-system.md#component-lookup-order) and
  [§ Fidelity rules](../../references/design-system.md#fidelity-rules) through Phases 3–4 —
  design map first, a `Screens` card, then each component's card, ported exactly. `tokensPath`
  `"pending"` → this task materializes the tokens
  ([§ Token materialization](../../references/design-system.md#token-materialization)). After
  the own check, run [§ Design fidelity loop](../../references/design-system.md#design-fidelity-loop)
  before Phase 5 — shoot, diff, up to 3 fix passes, `ck-lite note` the `Design fidelity` line.
- **pending** → the design is being made at claude.ai/design. Add the design question to
  Phase 2.3's round — asked even when nothing else is ambiguous.
- **none / undecided / not a UI task** → nothing; build from the architecture doc.

**Replica — a task whose criteria cite an `S-NN`** ([replicate.md](../../references/replicate.md)):
`Read` `_ck-code-lite/docs/replica/<slug>/REPLICA.md` — its `## Tokens`, `## Components` and the cited
`## Screens` rows — and those screens' reference screenshots, and build to them. After the
own check, run its [§ Fidelity loop](../../references/replicate.md#fidelity-loop) before
Phase 5.

**Route — last step of 2.1.** Fix it from what `ck-lite context` printed and announce it in one
line: `Route: QUICK — <what changes>, size S, N files (pass --full to override).` or
`Route: NORMAL`. Eligibility is in [QUICK ROUTE](#quick-route). QUICK skips the
context-scout dispatch: `files:` already names everything it touches.

### 2.2 Branch — decided, announced, not asked

First, when resuming a `doing` task, look for its earlier work: a `branch: … · worktree: …`
line in the section `ck-lite context` printed (a parallel run leaves one), then
`git branch --list 'task/T-NN-*'`. A worktree that still exists → name its path, say the work
lives there (`cd` into it and re-run `/ck-code-lite:build T-NN`), and stop. A branch without
one → `git checkout` it; that is this task's branch.

| Current branch | Action |
|---|---|
| `task/T-NN-*` for this task | stay |
| `main`, `master`, `develop`, `release/*` | `git checkout -b task/T-NN-<slug>` |
| `task/T-MM-*` for another task | this task `needs` T-MM → `git checkout -b task/T-NN-<slug>` here, stacked on it. Otherwise → `git checkout -b task/T-NN-<slug> <trunk>` from the protected branch it grew from (`main`, else `master`, else `develop`) |
| anything else | stay — the user put the checkout there |

Leaving another task's branch with uncommitted changes would carry its work into this one:
`git status --porcelain` lists anything besides `_ck-code-lite/tasks/PLAN.md` → stop and point at
`/ck-code-lite:ship T-MM` first.

Announce it in one line: `Branch: task/T-05-missing-file (created from main)`. Nothing else
moves the working tree for the rest of the run. Then `ck-lite-bootstrap commit`: it commits the
plugin guard `start` left uncommitted, alone, on this branch, so the gate never counts it as
unchecked code. Silent when there is nothing to commit; relay its line when it commits.

### 2.3 Clarify — HARD GATE, only on genuine ambiguity

**At most one `AskUserQuestion`, at most 4 questions**, and only where two readings of the
acceptance criteria would produce materially different code. Unambiguous criteria → no
question at all; a ceremonial round is a defect.

The one exception is a UI task whose design is **pending** (Phase 2.1). The round then carries:

```
Question: The Claude Design system for this UI is not linked yet. Build against it?
Header:   Design
Options:
  - Paste the claude.ai/design URL (Other) — links it now, then builds this task against it.
  - Build without it — UI from the architecture doc; restyle later from the design.
  - Stop — I'll finish the design first.
```

A URL → invoke `/ck-code-lite:design <url>` via the Skill tool, then continue as **linked**.
`Build without it` → `ck-lite note T-05 "built before the design was linked"` and continue.
`Stop` → leave the task `todo` and end the run.

### 2.4 Mark it started

```bash
ck-lite set doing T-05
```

**Background tests, before any code.** `ck-lite-headless`. `ck-lite-headless: OK` → nothing.
`FOREGROUND` lines → convert each now, without asking, per
[background-tests.md](../../references/background-tests.md): re-run until it prints OK, run
the e2e suite once through `ck-lite-qa`, then `ck-lite files T-05 <paths>` and
`ck-lite note T-05 "e2e moved to the background: <paths>"`. It is not task scope, so it never
counts toward QUICK's step-up.

**Unfinished checks, same call.** `ck-lite-qa gate --base auto`: `RED` or `UNCHECKED` is work an
earlier session left ([qa-lane.md § The gate](../../references/qa-lane.md#the-gate)).

**Heavy tests.** `ck-lite-heavy detect && ck-lite-heavy list`, same call. `CANDIDATE` lines → declare the
suites first. A declared suite never runs in the build: write and mark the spec, and run only the
file you wrote or edited ([heavy-tests.md](../../references/heavy-tests.md)).

Then open the session's task list: one `TaskCreate` per phase still ahead — RED, GREEN,
cleanup, QA, complete (QUICK: change, check) — each with an `activeForm` (`Writing the failing test`). Flip each to
`in_progress` when it starts and `completed` when it ends (`TaskUpdate`; `TodoWrite` only where
the session has no `TaskCreate`), never batched to the end.

## PHASES 3–4: RED, GREEN, CLEANUP

`Read` [tdd-cycle.md](../../references/tdd-cycle.md) and follow it whole: **RED** (no
implementation file before an observed failing test), GREEN, the bounded cleanup pass, and the
own check (its tests and changed files, never the suite). Inline, each touched path not yet in `files:` is recorded with
`ck-lite files T-05 <path>…`, and a dependency researched under GREEN gets its `## Stack`
line `Edit`ed into `_ck-code-lite/docs/ARCHITECTURE.md` here.

`test: (none)` stops at RED. Ask (`AskUserQuestion`): name a test command — record it in
`## Commands` and continue — or record a documented exception with `ck-lite note T-05
"test exception: <reason>"` and proceed without RED or the own tests. Never pick the
exception on the user's behalf. Under that exception Phase 5 passes `exception: <reason>`.

## PHASE 5: QA — in the background

Right after the own check, **in one message** ([qa-lane.md § Start
it](../../references/qa-lane.md#start-it)):

1. `ck-lite-qa start T-05 --at work --base auto …` with the `## Commands`, and its
   `ck-lite-qa wait T-05 --end` as a background Bash call;
2. the reviewer, `ck-code-lite:qa-validator`, supplied inline with:
   - the task ID and a `Criteria:` line — `ck-lite criteria T-05`, run by the reviewer
   - its `files:` list, the directory, and the base to diff against
   - under a recorded test exception only, `exception: <reason>`
   - for a task that wrote a heavy spec only, `heavy: <file> — PASS` from its own run
   - for a UI task with a linked design only, `design: _ck-code-lite/docs/design-system/index.md — <the recorded
     Design fidelity lines, or none>`
   - for a task citing an `S-NN` only, `replica: S-NN — <the recorded Fidelity line, or none>`

Wait for neither: a review finding is fixed the moment it arrives, and Phase 6 is asked as soon as
the review passes.

**Iteration cap 3.** On a review `QA: FAIL` or a red run ([§ When it
ends](../../references/qa-lane.md#when-it-ends)), fix the specific failure, run the own check, and
start Phase 5 again on the new state. A `lesson:` line under the failure is a fix another project
already found: try it first. At the third failure, escalate (`AskUserQuestion`):

- `FIX MANUALLY` — hand back, task stays `doing`
- `ACCEPT AS-IS` — `ck-lite note T-05 "<the shortfall>"`, `ck-lite-qa waive T-05 "<the shortfall>"`
  when the run is red, then continue
- `ABORT` — `ck-lite set todo T-05` and stop

Review the diff in this context **only** on the [QUICK ROUTE](#quick-route), or when the
qa-validator agent type is unregistered, and say so.

## QUICK ROUTE

For a task whose whole change is cosmetic: a label, copy, a style or token, an icon, a
constant. It keeps every check that can catch a broken change and drops the ceremony that
cannot. One task only, never in PARALLEL MODE.

**Eligible only when all of these hold**, read from `ck-lite context` (no extra read):

- `size: S`, and every criterion changes a literal or presentational value: text, a label, a
  class, a style, a token, an icon, a constant. None adds behaviour, a branch, state, an API
  or data shape, persistence, an auth or permission rule, a dependency or a migration.
- `files:` names 1 to 3 existing paths, and none is a manifest, lockfile, CI, test-runner
  config or migration.
- Not a UI task whose design is pending (2.3 still has to ask about it). A linked design's
  rules still bind a style change.

**Who decides.** `--full` → never QUICK. `--quick` on a task that fails a condition →
`Route: NORMAL — --quick refused: <condition>`. Otherwise an eligible task takes it unasked.

**What changes — nothing else does:**

- **2.1** — no context-scout dispatch, no stack lookup.
- **3–4** — when a test asserts the value being changed, edit that test to the new value
  first, see it fail through `ck-lite-qa`, then change the code. When no test asserts it,
  write none — a test that pins a label catches no bug — and record
  `ck-lite note T-05 "quick: no test asserts <value>"`. A criterion that turns out to change
  behaviour gets a real RED test and ends QUICK. The cleanup pass is one read of the diff for
  a restating comment or dead code. The own check still runs.
- **5** — no agent: the same background run, and the diff read here against the criteria.
- **6** — one or two steps that show the change: the screen, and what it should now read.

**QUICK steps up to NORMAL by itself** the moment the change outgrows it: the diff (`_ck-code-lite/`
and the background conversion excluded) reaches more than 3 files or 40 changed lines, adds a
file, touches a manifest, lockfile, config or migration, or needs a behaviour test. Say
`Route: QUICK → NORMAL — <reason>` and finish on the normal path from where you are: full RED
for the new behaviour, the cleanup pass, and Phase 5 with its reviewer.

## PHASE 6: MANUAL TEST GATE

QA proves the tests pass, not that the feature is usable. Asked as soon as the review passes,
while the background run goes on: the user tests while the suite does. Present 2–4 concrete steps derived
from the criteria, plus one edge case worth poking:

```
## Try it

1. Run `pnpm run dev` and open http://localhost:3000/login
2. Sign in with a valid account — you should land on the dashboard
3. Sign in with a wrong password — you should see an inline error, not a redirect
4. Edge case: submit with an empty password field
```

Then **one `AskUserQuestion` carrying both questions** — "Manual test result?" `PASS` /
`ISSUES`, and "Ship now?" `SHIP` / `SKIP` (used only on `PASS`).

`ISSUES` → `ck-lite note T-05 "<what the user saw>"`, write a regression test that reproduces
it, confirm it fails, apply the minimum fix, run the own check, then **re-run Phase
5** — QA is mandatory after every fix. Back to this gate. **Cap 3 cycles**, then escalate with
Phase 5's three options.

## PHASE 7: COMPLETE

Review `QA: PASS`, manual `PASS` and the background run green — every criterion is met. The first
two in and the run still going → say so in one line, keep the ship answer, and end the turn: the
run's notification brings this phase back.

```bash
ck-lite done T-05
```

It ticks every box in the section and flips the task to `done`, verified. After `ACCEPT
AS-IS`, use `ck-lite set done T-05` instead: unmet boxes stay unticked, so the plan says what
was not delivered.

Print a short summary: what was built, files changed, tests added, QA verdict. Then apply the
ship answer without asking again — `SHIP` invokes `/ck-code-lite:ship T-NN`, `SKIP` prints
that command as the next step.

## RULES

- **Never run in a full ck-code project** — Phase 0 hands it to the `/ck-code:*`
  counterpart, once; a skill reached by a ck-code redirect BLOCKs instead of bouncing back.
- **Never edit or create an implementation file before a test run has been observed
  failing.** No test runner → stop and ask; never assume the exception. The one carve-out is
  a QUICK value change that no test asserts, noted in the plan.
- **Never take the QUICK ROUTE on a task that fails one eligibility condition** or in
  PARALLEL MODE, never stay on it past a step-up condition, and never skip its Phase 5
  background run or the manual gate — QUICK drops ceremony, never a check.
- **Never let a test open a window in front of the user** — convert every
  `ck-lite-headless` hit before task code, never ask whether to, and never write a
  `ck-headless: allow` marker ([background-tests.md](../../references/background-tests.md)).
- **Never run a heavy test the task did not write or edit**, and never hand one to QA — `ship` asks
  once before the push ([heavy-tests.md](../../references/heavy-tests.md)).
- **Never mark an inline task `done` without a review `QA: PASS` and a green run**, or an explicitly
  recorded ACCEPT AS-IS.
- **Never wait on a suite, a build or a lint while there is other work** — start it, move on, act on
  its notification ([qa-lane.md](../../references/qa-lane.md)).
- **Never skip the manual-test gate**, and never split its two questions into two calls.
- **Never proceed past an `ISSUES` answer without re-running QA.**
- **Never ask more than one clarify round**, never more than 4 questions, and never ask
  which branch — Phase 2.2 decides it.
- **Never build on `main`, `master`, `develop`, or `release/*`.**
- **Never create or enter a git worktree for a single task.** Isolation is only ever cut by
  the PARALLEL MODE orchestrator, for a wave of ≥ 2.
- **Never `Read` or `Edit` `_ck-code-lite/tasks/PLAN.md`** — every read and write is a `ck-lite` call, whose
  cost is the same at any plan size and which keeps the row and meta line in step.
- **Never run a test, build or lint command outside `ck-lite-qa`**, and never pipe one into
  `tail`/`grep` — the log already holds the output; a second run to slice it is pure waste.
- **Never run the suite or the build in this context** — the background run does, once, scoped by
  `ck-lite-affected`. The area backstop runs at the wave's merge and at ship.
- **Never write code beyond the acceptance criteria.** Anything extra is a new task.
- **Never search the codebase or research a technology in the main agent** — the
  `ck-code-lite:context-scout` and `ck-code-lite:researcher` sub-agents (haiku, low effort)
  do it and return a compact brief.
- **Never look up a technology `## Stack` already lists, and never install a version from
  memory** — the bullets are the cache; only a new dependency costs a lookup
  ([stack-research.md](../../references/stack-research.md)).
- **Never create a file under `_ck-code-lite/tasks/` other than `PLAN.md`.**
- **Never write a literal visual value a linked design defines a token for, and never build a
  component a cached card covers without reading the card** — the design is the spec.
- **Never call `DesignSync` or `Artifact` here** except through `/ck-code-lite:design` after the user pasted a
  URL — UI builds from the committed cache.
- **Never commit or push here** — that is `/ck-code-lite:ship`.
