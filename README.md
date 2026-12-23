# ck-code-lite

Five skills. Two files. Ship an app fast without losing the steps that keep it correct.

`ck-code-lite` is the fast path: describe what you want, get an architecture doc and a
flat task list, then build tasks one at a time — each with a failing test first wherever it carries logic, a bounded
cleanup pass that refuses to keep code the repo already has, an isolated QA pass, and your
own hands-on sign-off before it counts as done. The bookkeeping between those steps is
scripted, so a run's cost tracks the work in front of it, not the age of the project.

## Skills

| Skill | Use it when | Produces |
|---|---|---|
| `/ck-code-lite:start` | A project needs its plan — new idea, existing codebase, or more tasks. `--tests` trims a slow test suite instead | `_ck-code-lite/docs/ARCHITECTURE.md`, `_ck-code-lite/tasks/PLAN.md`; with `--tests`, a smaller, faster suite left for `ship` |
| `/ck-code-lite:design` | A project with a UI should be designed first, in Claude Design or Figma — or you have a claude.ai/design, claude.ai/artifact or figma.com URL to link — or you want to see the linked design (`preview`), or an existing app replicated (`replicate <source>`) | `_ck-code-lite/docs/design-brief.md`, `_ck-code-lite/docs/design-system/`, `_ck-code-lite/docs/replica/` |
| `/ck-code-lite:build` | Implementing one task end to end — or several at once, in waves | Code, tests, tasks marked `done` |
| `/ck-code-lite:ship` | Committing finished work | A conventional commit, an area test check before the push, and a PR |
| `/ck-code-lite:report` | ck-code-lite itself did something wrong — or its hook spotted a crash in one of its scripts | A scrubbed GitHub issue on this repo (or a comment on the existing one), filed after your one yes |
| `/ck-code-lite:release` | Publishing a new version: bump, tag, build, release | A merged release PR, a tag, the project's build started and checked |

```
/ck-code-lite:start "a CLI that counts words in a file"
/ck-code-lite:build
/ck-code-lite:ship
```

### One folder: `_ck-code-lite/`

Everything ck-code-lite writes lives under `_ck-code-lite/` (`tasks/PLAN.md`,
`docs/ARCHITECTURE.md`, `docs/areas/`, the design cache), so it never collides with your own
`docs/` or `tasks/`. The underscore keeps it visible to search, unlike a dot-folder. A project
from before 1.28.0, or a `/ck-oneshot:shot` run that stopped before its hand-over, is moved in
by the first lite command after one question: `git mv`, so history follows, and one commit
(`ck-lite migrate --check` shows what would move). Moving on to the full workflow later?
`/ck-code:migrate` takes a lite or one-shot project over.

### Releases that follow the project's own process

`release` publishes a version the way **this project** does it. The steps are written once in
`docs/RELEASE.md`: which files carry the version, where the release PR goes (you merge it), where the build
runs, and how to check what was published. The first run drafts that recipe from facts it
gathers in one call and shows it for approval. Every later release follows it without asking,
except for one version question. A step only you can do, such as a merge, a secret or a store
upload, is asked and then checked, never waited on in silence. Running `release` again resumes
a release that stopped half way.

A project whose private repo has run out of Actions minutes, with installers built in a public
repo started by hand, is handled: the tag is pushed, the public workflow is dispatched, and its
build is watched in the background down to one result line. What one project learns is kept as a
one-line lesson in `~/.claude/ck-lessons.md`, which every project on the machine and both ck
plugins read. A lesson is printed only when it matches the project's facts or the error at hand,
so it costs nothing until it applies.
The build reuses them too: when a QA command fails, `ck-lite-qa` prints up to three lessons whose
error matches the log, and a failure fixed in the environment (a missing browser, a busy port,
a stopped service) rather than the code is recorded with `ck-lite-release learn`, so the next
project skips that debugging.

### Design first with Claude Design

A project with a UI is offered a design-first step before anything is built — once, in
`start`'s single question round. Say yes and Claude describes the product back to you, asks
only what the design depends on (brand, platform, dark mode), and writes
`_ck-code-lite/docs/design-brief.md`: a complete prompt for [claude.ai/design](https://claude.ai/design),
with real screens, real content, every empty, loading and error state, and output conventions
that make the result machine-readable. The brief is copied to your clipboard.

```
/ck-code-lite:design "a habit tracker for runners"   # describe → brief (or let start chain it)
# paste the brief at claude.ai/design, iterate, copy the project URL
/ck-code-lite:design https://claude.ai/design/p/…    # link: tokens + every card cached in the repo
/ck-code-lite:design https://claude.ai/artifact/…    # a design moved to claude.ai links the same way
/ck-code-lite:build                                  # UI tasks port the cached components exactly
```

Linking caches the whole design system under `_ck-code-lite/docs/design-system/` — foundations as tokens,
every component and screen card verbatim — so builds never touch the network. The first UI
task writes the token file; every UI task maps each screen and component to its card, then
ports markup, element order, class names, text and every CSS value exactly — no value rounded to
a token, no library default, nothing added or dropped. After its tests pass it screenshots the
card and the built screen at the same viewport, diffs them and fixes what differs (up to 3
passes); QA fails a literal a token covers, a value that differs from its card, or a difference
left over. A UI task reached while the design is still pending asks once: paste the URL to
link now, build without it, or stop. `/ck-code-lite:design` again refreshes the cache — one call
when nothing changed.

A **regular Claude Design project** — screens drawn directly, not a design system — links the
same way from its URL: each page is a screen card, its CSS variables (per theme) are the tokens,
and each component is built from the screen that draws it. A project can also link **both** a
design system and a design: the system's tokens and component cards, the design's screens.
Fidelity screenshots borrow the app's own font files (`--fonts`), since Claude Design's font
files are never cached.

### Design in Figma, imported exactly

A Figma file links the same way as a Claude Design project, from a frame, page or file URL:

```
/ck-code-lite:design https://www.figma.com/design/<key>/App?node-id=12-34   # import exactly
/ck-code-lite:design figma "a habit tracker for runners"                    # brief → drawn in a new Figma file
/ck-code-lite:design preview                                                # see the cached design in a browser
```

With a Figma personal access token (saved once to `~/.config/ck/figma-token`, or `FIGMA_TOKEN`),
each frame is imported **exactly**: Figma's own 1× render as the fidelity reference, the raw layer
tree, every layer's CSS derived by fixed rules (auto-layout → flex, exact px, colors, gradients,
strokes, shadows), a static HTML rebuild checked against the render, SVG icons and image fills,
and named styles as tokens. Nothing is estimated, and icons are never swapped for a library's.
Without a token, the official Figma plugin (`claude plugin install figma@claude-plugins-official`)
gives the MCP tier: Figma's render plus its reference code. `figma [idea]` writes the brief and,
with that plugin, draws it in a new Figma file, then links it. UI tasks build against the cache
with the same fidelity loop, diffing the app against Figma's own render.

`preview` serves the cached design on `127.0.0.1`: every token as a swatch, every card, each
Figma frame beside its rebuild, and the last build's design · app · diff with an overlay.

### Replicate an existing app

Point `design` at software you want copied and it captures it, then writes a spec to plan from:

```
/ck-code-lite:design replicate https://app.example.com     # website or web app (login: ck-lite-replicate login <url>)
/ck-code-lite:design replicate "/Applications/Some App.app" # Electron: real DOM; native macOS: UI tree, strings, colors
/ck-code-lite:design replicate cli mytool                  # a CLI's whole --help tree
```

Android (adb) and iOS Simulator apps are snapped screen by screen as you navigate; a source
tree or plain screenshots work too. `ck-lite-replicate` needs only Node ≥ 22 and an installed
Chrome — no npm install. The result is `_ck-code-lite/docs/replica/<slug>/REPLICA.md`: every screen with its
reference screenshots, flows, the captured tokens, components, data and the states it could not
see. Someone else's product is replicated as **reference only** — layout, flows and the token
system, never its logo, name, imagery or copy. `start` turns each screen into a task, and a UI
task shoots the running app, diffs it against the reference and fixes what differs, once.

Independent tasks do not have to wait in line:

```
/ck-code-lite:build T-02 T-05     # both at once, one git worktree each
/ck-code-lite:build --group auth  # one feature: its tasks and what they need, nothing else
/ck-code-lite:build --group       # the next feature with ready work, detected for you
/ck-code-lite:build --waves       # the whole remaining plan, dependency-ordered
/ck-code-lite:build --auto        # the next feature, unattended — no question until it finishes
```

A long plan holds several features at once, so every task carries a `group:` — the feature it
belongs to, written by `start`. `--group <name>` builds that feature and the unfinished tasks
it stands on, never a sibling feature. Tasks with no tag (older plans) are grouped by their
`needs` links, as `linked-T-04`, so an untagged plan splits too. `ck-lite groups` lists them,
and `ck-lite group <name> T-NN…` tags existing tasks.

Waves come from the plan's own `needs` column (`ck-lite waves` works them out), and two tasks
that declare the same file never run together. Every task in a wave is built by a dispatched
`task-builder` agent — which carries only the TDD rules, not the whole skill — but the isolation
follows the wave's width: two or more tasks each get their own worktree and merge back
after an integrity check and a review, while a wave holding a **single** task runs solo in
the main checkout — no worktree to cut, no cold dependency install, nothing to merge. The
manual sign-off runs once per wave either way.

Concurrency is the *only* reason this plugin ever cuts a worktree. `start` and `ship` never
do, and neither does a single `build` task, which runs inline on a branch created in place.
The orchestrator dispatches isolation without entering it: after every wave it proves it is
still in the main checkout on the branch it started from. A merged worktree is removed as
soon as it is signed off, and no run ends with an unmerged one the user did not explicitly
choose to keep — anything still standing is reconciled before the report, with the option to
merge it there and then.

A waves run also stays bounded: at most four tasks per wave, acceptance criteria read one
wave at a time, each finished task collapsed to a single ledger row, and a checkpoint every
three waves offering to stop. Stopping costs nothing — status lives in `_ck-code-lite/tasks/PLAN.md`, so
`--waves` resumes from it in a fresh context. The four guarantees below hold in a parallel
run exactly as they do in a single one.

`--auto` runs unattended. Alone it takes **one feature** — the first with ready work
(`ck-lite groups --next`) — and its report names the next one; `--waves --auto` runs the whole
plan, and `--auto` after task IDs or `--group` runs that scope. Every question takes its
recommended answer — all tasks kept, `CONTINUE` at checkpoints, the narrowest reading of an
ambiguous criterion (recorded as a note), `KEEP` for anything left unmerged. QA and the
integrity checks still gate every merge. The manual sign-off is deferred, not dropped: each
task gets a `manual test pending` note and the final report carries one checklist of steps to
try. With no test command it refuses to start rather than build without a failing test.

### Fewer, stronger tests

A test exists where a wrong edit could break behaviour without a compile, type or lint error:
business rules, validation, permissions, state changes, algorithms, and every bug fix. Those are
written first and run first. Criteria with no logic — static UI, copy, styles, config, wiring,
pass-through CRUD — get no unit test; the own check, the reviewer and your manual test cover them.
Each test file keeps to the main path plus the edge a criterion names, and end-to-end specs cover
only the 3–5 journeys a user would notice broken first.

### Reuse before new code

The build looks for an existing helper, type or utility before writing one, and searches the repo
again for each one it added. The reviewer checks it a last time: new code that repeats what the
project already has fails the review, with both places cited.

An existing project with a slow suite trims it in place:

```bash
/ck-code-lite:start --tests --dry-run
```

It times the suite, moves database and browser suites out of the build loop, parallelises a serial
runner, removes fixed sleeps, and deletes or merges duplicate, trivial and implementation-coupled
tests. It never touches production code, never removes the only test of a logic behaviour or a
regression test, and finishes only when the suite is green and coverage has not dropped. Drop
`--dry-run` to apply; `/ck-code-lite:ship` commits the result.

### Quick builds for cosmetic tasks

A task whose whole change is a label, copy, a style or token, an icon or a constant (size `S`,
at most three named files, no new behaviour) takes the **QUICK** route on its own, announced in
one line. It skips the context scout, stack research, the cleanup pass and the QA agent. It
keeps the checks: a test that asserts the old value is updated first and seen failing, the
affected tests, build and lint still run (inline, reusing the passing run), and the manual
gate is one or two steps. The moment the diff grows past three files or 40 lines, or needs a
behaviour test, it steps back to the normal route by itself. `--full` forces the normal route,
and `--quick` asks for QUICK but still checks that the task qualifies.

```
/ck-code-lite:build T-04 --quick   # still refused when the task is not cosmetic
/ck-code-lite:build T-04 --full    # the normal route, whatever the task
```

### Tests never take your focus

No test run opens a browser or an app window in front of you. `ck-lite-qa` runs every command
with `E2E_HEADLESS=1`, and before any task code `build` runs `ck-lite-headless`. It lists the
setups that would show a window: `headless: false`, `--headed`/`--ui`/`--debug`, `cypress open`,
and an Electron e2e suite whose app never hides its window. `build` converts each one right
away, without asking (an Electron app keeps its window hidden and out of the Dock under
`E2E_HEADLESS`). A line marked `ck-headless: allow` is left as it is.

### Parallel builds share the CPU

Every build, test and lint run on the machine — any project, any worktree, and ck-code's
`ck-qa` too — takes one of `CK_QA_SLOTS` CPU slots first (default: cores ÷ 8, at least 1;
`0` turns it off). Three worktrees building at once take turns instead of each using every
core, so the first result arrives sooner and the machine stays responsive. Inside a slot a
CMake or cargo build gets the slot's share of the cores (unless you set
`CMAKE_BUILD_PARALLEL_LEVEL` / `CARGO_BUILD_JOBS`), commands run under `nice -n 10`
(`CK_QA_NICE`), and an installed [ccache](https://ccache.dev) serves every worktree's cold
C/C++ build from one cache — `brew install ccache` to turn that on. A run that has waited 30 s
starts anyway when the machine is half idle (`CK_QA_OVERFLOW`), and a command still running
after an hour (`CK_QA_TIMEOUT`, default 3600 s) is stopped with its processes and fails as
timed out, so a hung run never holds a slot for hours.

Tests leave no disk behind. `ck-lite-qa` prunes its own logs after 7 days (`CK_QA_KEEP_DAYS`),
and after each run removes the Docker containers its test commands created in this checkout once
they have stopped, with the volumes only they used (`CK_QA_DOCKER=0` turns that off). `ck-lite-qa tidy`, the
last step of every build, removes the ones still running, stops the compose services the tests
started (data kept) and frees the background test checkout in `~/.ck-qa/lanes`. Retiring
or reclaiming a worktree also removes its containers and its own compose volumes. For a
machine-wide cleanup, use ck-tools' `/ck-tools:disk-clean`.

Wave runs clean up after themselves. `ck-lite retire` removes a merged worktree even while
Claude Code's session-long `claude agent` lock is on it, lifting that lock only when its
session is gone or is this one. Agent worktrees earlier runs left behind, merged and clean, are
offered for retirement in one question (`ck-lite sweep`; retired by default under `--auto`);
unmerged, dirty or hand-made ones are only reported. At the end of a run `ck-lite-qa reap` stops
any wait loop an agent wrote by hand. Fresh worktrees fill their submodules from the main
checkout (`ck-lite submodules`) instead of cloning them again.

### Report a bug in ck-code-lite

When one of ck-code-lite's own scripts crashes, a hook spots it and Claude offers to report
it; `/ck-code-lite:report` does the same for anything you notice. Home paths, project names,
emails and tokens are scrubbed, an existing report is found first, and nothing is filed
without your yes. Without `gh` signed in you get a saved draft and a prefilled issue link.

Slow suites run less. `ctest` gets `-j` (the run's share of the cores) once a parallel run
has passed like a serial one — 82 s → 10 s on a 590-test suite — and an older line without it
is checked once by the next build. On Catch2, a task's own runs skip ctest's one process per
case: each test binary runs once, filtered by file (`-# {tags}`), so RED and GREEN take
seconds instead of the whole suite. An end-to-end suite (`test-e2e`) or an integration suite
needing a database or a server (`test-integration`) never runs inside a task: declared in
`.ck-heavy-tests`, it is dropped from every QA pass, a task runs only the spec file it wrote (marked
`// ck-heavy: T-05`), and `ship` asks before the push: this branch's specs, every affected one, the
whole suite, or skip. Tests go in the file that mirrors the code under test, never a catch-all, so a
change selects only the tests that really reach it.

### Every prompt goes through the workflow

You do not have to type the slash command. In an adopted project (one with `_ck-code-lite/tasks/PLAN.md`
or `_ck-code-lite/docs/ARCHITECTURE.md`) the mod's `prompt.submit` hook ([below](#the-mod)) injects
[`references/prompt-routing.md`](references/prompt-routing.md) — a three-line intent → skill
table — as context for each free-text prompt, so "implement T-03" runs `build`, "the parser
crashes on empty input" runs `start` to add the task and then `build`, and "ship it" runs
`ship`. The chosen skill is announced in one line and invoked; the prompt is the consent. The
hook stays silent on a slash command, on a reply shorter than 12 characters (an answer to a
running skill), in a repo that never adopted the workflow, and in a full ck-code project,
whose own router owns the prompt. It also skips anything that is not your own prompt (a task
notification, another session's message). Pure local read; a failure lets the prompt through.

### The mod

ck-code-lite ships a small **mod**, an in-process hooks module (`hooks/mod/register.tsx`,
Claude Code ≥ 2.1.334). Apart from the cost guard below, it acts only in a lite project and
calls `ck-lite`, the script the skills call, so nothing in it is load-bearing: under `--bare`, `--safe-mode` or an older
Claude Code every skill still works. A lite project follows the skills' own rule: no
`_ck-code/tasks/VERSION.md` stamp, and `_ck-code-lite/tasks/PLAN.md` (even beside an unstamped `_ck-code/docs/architecture/`)
or a `_ck-code-lite/docs/ARCHITECTURE.md` with no `_ck-code/docs/architecture/` beside it — read from the nearest
folder up holding `_ck-code-lite/`, `_ck-code/`, `tasks/` or `docs/`, so a `cd` into a subfolder keeps it.

- **Band above the prompt** — `◆ ck-lite ▰▰▰▰▱▱▱▱▱▱ 4/7 57% 2 open · 1 ready`, then
  `▸ T-05 Count words → /ck-code-lite:build T-05`, with **Run** (runs it), **Use** (fills the
  prompt, never sends it) and **Hide**; that row folds away 8 s after a turn ends, leaving the progress line. It refreshes after every turn, and not at all while hidden; **Hide** and
  `/lite-band` (which toggles it) are both kept across sessions. The `band` setting turns it off.
  Outside the fullscreen layout (`/tui default`, tmux) a click never reaches the band: press
  **ctrl+x tab** to focus it, then **r** (Run), **u** (Use) or **h** (Hide); the band names these keys there.
- **Cheers** — a toast when a task is done (`✦ T-04 done — 4/7 (57%)`), and a bigger one when
  the whole plan is (`★ Plan complete — 7/7 tasks done!`).
- **The ck look** — in a lite project, flat one-cell glyphs replace the default tool rows: `⌕`
  searches, `≡` reads, `✎` writes, `±` edits, `❯` shell, `◈` agents, `✦` skills, `☐`/`▣` tasks,
  each with its subject and state (`◌` running, `✓` done, `✗` failed); a folded run of reads and
  searches is one line (`✓ ≡ 3 · ⌕ 2`), and the spinner says *Test-driving…*. Terminal only. The
  `theme` setting turns it off.
- **Task board** — a task builder's own task list (RED, GREEN, cleanup, own check) shows on the
  band while it runs: `◈ Build T-03 ▰▰▱▱ 2/4 ▸ Writing the failing test`. The build skill opens
  a task list in the session too, one task per phase, or one per dispatched task in waves.
  Claude 5 models offer the task tools only with `CLAUDE_CODE_ENABLE_TODO_TOOLS=1` in your `settings.json` `env`; without it the board stays empty.
- **Compaction at the right moment** — the session is compacted between turns, when its detail is
  already in the plan and git, and never under 400K tokens (80 % of `compact_at`):

  | Moment | When |
  |---|---|
  | **A task is finished** | a task was done (or planned) since the last compaction, and nothing is in progress |
  | **A wave run is over** | two or more builders have ended with nothing left in progress |
  | **The context is large** | past `compact_at` (500K by default), even with a task in progress or a question open |
  | **The prompt cache is about to expire** | idle, with nothing in progress: compacting now reads the cache; the next prompt after the expiry would write the whole context again |

  Never under a running agent, after an interrupt or an error, or once you have typed the next
  prompt. A question waiting for you holds a finished task's compaction until `compact_at`. On a
  model whose window is smaller than that, only Claude Code's own auto-compact runs; it has its own
  threshold (the `autoCompactWindow` setting) and can also run before the mod does. Every compaction, the engine's own included, is told to keep the skill and phase,
  the task, branch and worktree, your decisions, any open question, the last failing test and the
  next step. The `compact_after_waves` setting turns the mod's own compactions off.
- **Next command in the empty prompt, and what a push does** — in the terminal, a new session's dim
  example line is the next build command, and a plain `git push` or `gh` write says above its
  permission prompt what it does (`Opens a pull request on GitHub; it merges nothing.`).
- **Build-run notification** — a desktop notification when a run of two or more task builders
  finishes (`Build run finished — 5/8 tasks done`), needs you (a failed QA, a held task) or stops
  on an API error. Once per run; Desktop drops it if you are back within 5 s. The `notify` setting
  turns it off.
- **Chat names** — the chat is named after what it works on, in the Desktop sidebar and the terminal:
  `T-05 · Export as CSV`, `Feature · Export csv`, `Plan · …`. A bare `build` is named once its task is
  in progress, and a name you typed is kept. No tokens. The `chat_titles` setting turns it off.
- **Summary panel** — **Summary** on the band, or `/lite-summary [T-NN…]`, opens what this chat builds:
  status, acceptance criteria, steps, files and notes. Esc or **Close** leaves it; with no panel to
  open, the command prints it.
- **Commands with no model turn** — `/lite-status` (`ck-lite open`), `/lite-waves [T-NN…]`
  (the wave plan) and `/lite-check` (validates the plan) print at once, even mid-turn.
- **The plan is written only through `ck-lite`** — a `Write` or `Edit` of `_ck-code-lite/tasks/PLAN.md` is
  refused with the `ck-lite` command to use ([plan-format.md](references/plan-format.md)), or,
  for a `CORRUPT` task no `ck-lite` write repairs, a request that you fix the named lines.
- **No AI attribution** — the engine's commit and PR attribution text is dropped, as `ship`
  requires.
- **Task-id completion** — typing `T-0` in the prompt box offers the open tasks.
- **Update check** — in every project: when the marketplace serves a newer ck-code-lite than the
  one loaded, one toast per new version and a band row until you update
  (`▸ ck-code-lite 1.10.0 is out (you have 1.8.0) · /plugin update ck-code-lite@ck-marketplace, then restart`).
  Checked at most every 6 hours, never for a `--plugin-dir` checkout. The `update_check` setting
  (or `CK_UPDATE_CHECK=off`, or `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC`) turns it off.
- **Cost guard** — the one part active in every project: caps every model request and
  sub-agent at `high` effort, refuses a `fable` dispatch until you approve it (a workflow's agents included), and gives an
  `Explore` or `general-purpose` dispatch with no `model:` a cheap one (`haiku` / `sonnet`)
  instead of your session model. The `cost_guard` setting turns it off. Code search and
  technology research run in the `context-scout` and `researcher` agents (haiku, low effort),
  never in the main agent; `task-builder` runs on `sonnet`.

`claude plugin validate .` and `claude plugin test .` check it offline (`tests/mod/`), and CI
runs both.

### Plugin redirect

`start`, `design`, `build`, `ship` and `release` never run in a full ck-code project (`_ck-code/tasks/VERSION.md`,
or `_ck-code/docs/architecture/` with no `_ck-code-lite/tasks/PLAN.md`). Before reading or writing anything they run
the ck-code counterpart for you — `build` → `/ck-code:build`, `ship` → `/ck-code:ship`,
`start "<text>"` → `/ck-code:plan --quick`, `design <url>` → `/ck-code:design ds <url>` — so a
mistyped command never writes a second plan beside the stories. ck-code does the same in the
other direction: `/ck-code:build T-03` in a lite project runs `/ck-code-lite:build T-03`. A
redirect happens once, never back, and falls back to a ⛔ warning when the other plugin is
not installed.

## The four guarantees

Speed comes from deleting ceremony, not from deleting checks. These four are hard gates
and cannot be skipped:

1. **A failing test before the code.** No implementation file is created or edited until
   a test run has been observed failing. No test runner in the project? `build` stops and
   asks — it never proceeds pretending the step happened.
2. **QA against every acceptance criterion.** Delegated to an isolated subagent that runs
   your project's own commands and returns a verdict, so unbounded suite output never
   floods the session.
3. **Manual sign-off.** You are given concrete steps to try and asked for the result.
   `ISSUES` writes a regression test and loops back through QA — it does not ship.
4. **Clarify before building.** One batched question round on genuine ambiguity, before
   anything is written. Nothing ambiguous means no questions at all.

## The files

`_ck-code-lite/docs/ARCHITECTURE.md` — stack, folder structure, decisions with their reasons, and a
`## Commands` block holding the project's real test/build/lint commands. `build` reads it
every run and passes those commands to QA. Each `## Stack` line holds a version `start` looked
up in the package registry (never from model memory), its verified date, and a few current
best-practice bullets from context7. That makes it a cache: `build` codes to those bullets
without fetching anything, looks up only a dependency a task adds, and `start` refreshes a
line once it is 90 days old. Past 150 lines, `start` moves the largest area out
into `_ck-code-lite/docs/areas/<area>.md` and lists it under `## Areas`; from then on a task reads the core
plus only the area docs its files touch.

`_ck-code-lite/tasks/PLAN.md` — one table plus one section per task:

```markdown
| ID | Title | Status | Size | Needs |
|---|---|---|---|---|
| T-01 | Count words in a file | done | S | — |
| T-02 | Report an error for a missing file | todo | S | T-01 |

## T-02 Report an error for a missing file

T-02 · status: todo · size: S · needs: T-01 · files: src/count.js

### Acceptance
- [ ] A missing path exits non-zero with a readable message
```

Statuses are `todo`, `doing`, `done`, `blocked`. Tasks are `S` or `M` only. Every ID owns
exactly three lines — the table row, the header, the meta line. There is no generator, no
index, and nothing to regenerate; the file stays hand-editable.

### Lite at any size

The plan only grows (a mistaken task aside), so no skill ever reads or edits it. Every access is one call to
`ck-lite`, which parses the file in a pipe and prints only the answer:

| | |
|---|---|
| `ck-lite open` | open tasks with readiness worked out |
| `ck-lite context T-05` | the architecture core, the area docs the task touches, the task |
| `ck-lite set doing T-05` · `ck-lite done T-05` | a status move, row and meta line together, verified |
| `ck-lite add` · `ck-lite next-id` · `ck-lite drop` | new tasks, table rows generated; a mistaken one removed |
| `ck-lite waves --all` · `--group [name]` | dependency-ordered, file-disjoint waves |
| `ck-lite groups` · `ck-lite group <name> T-NN…` | open work per feature, the next one to run · tag tasks with a feature |
| `ck-lite check` · `ck-lite stats` | integrity, sizes, and the graduation notice |

Writes are locked and verified before they land: a write that would corrupt the plan is
refused and leaves it untouched, and parallel calls queue rather than overwrite each other.

**Cost per run tracks open work, not project age.** A plan with four hundred finished tasks
and three open ones costs what a three-task plan does — reads *and* writes, since a status
change no longer needs the file loaded to edit it. The plan is never split: an archive would
buy no tokens and add a lookup to every dependency check.

**You never wait for a test run.** RED and GREEN run only the task's own tests (the optional
`test-one` command), and the task ends with a check of its own files. Everything else runs **once,
in the background**: `ck-lite-qa start` checks the code in a checkout of its own (the *lane*,
`~/.ck-qa/lanes`, with copy-on-write `node_modules`) while the review, your manual test and the next
wave go on — one wave ahead at most. You are told when it ends. A red run is fixed forward; a
failure that was already there before the work is reported as `BASELINE`, not blamed on it, and a
test that timed out on a busy machine runs once more when it is calm. The only place that waits is
`ship`: nothing is pushed without `ck-lite-qa gate` green. A `.ck-qa-lane` file adds a `setup:`
command, or `off` to run in your checkout.

The run covers every test the task can reach: the tests of each changed file, then of every file
importing it — a service's test, the test of the controller that uses it, and on up the chain
(C/C++ through `#include`). `ck-lite-affected` works that out with `git` and `grep`, at no token
cost. A wave and `ship`, before the first push, run every test of each **area** the change touches
— a workspace package or a row of `## Areas` — so a backoffice change never runs the client's
suite. The whole suite runs only for repo-root config, a lockfile alone, migrations, fixtures or
env files. Every command goes through `ck-lite-qa`, which prints one line per command and keeps the
output in a log.

Once the project outgrows a flat plan — past 40 open tasks, 150 tasks in all, or 8 areas —
`start` and `build` say so once and point at `/ck-code:migrate`. It is a notice, not a wall.

## Install

```
/plugin marketplace add ckandrinirina/ck-code
/plugin install ck-code-lite@ck-marketplace
```

`start` (and `ship`, in a project that predates it) runs `ck-lite-bootstrap install`, which
commits the project opt-in into `.claude/settings.json` — `enabledPlugins`, an
`extraKnownMarketplaces` entry naming `ckandrinirina/ck-code`, and a `SessionStart` hook running
`.claude/ck-code-lite-required.sh`. That guard is silent wherever ck-code-lite is installed. On
a clone without it, it asks for the install; in a **cloud session** (claude.ai/code, Desktop or
mobile), which never installs a repo's plugins itself, it installs `ck-code-lite@ck-marketplace`
and asks you to type `/reload-plugins` once. Remote Control uses your own machine's plugins; an
SSH session uses the remote host's, where the committed marketplace entry offers the install.

Tested against Claude Code 2.1.337. [The mod](#the-mod) needs
2.1.334 or later, which `plugin.json` states in `engines`. **Code Mode** (experimental, opt-in)
needs 2.1.327: earlier releases refuse to start it beside a mod that hooks tool calls. The read-only
agents list `REPL` so they can use it; it has not been exercised in a live Code Mode build yet.

## ck-code-lite or ck-code?

They are **alternatives, not companions** — enable one per project. Both expose `build`,
`design` and `ship`, and running a project through both layouts will not end well.

| | ck-code-lite | ck-code |
|---|---|---|
| Skills | 4 | 15 |
| Planning artefacts | 2 files | epics, per-story files, generated indexes |
| Architecture | 1 core doc + optional area docs | per-feature docs + shared globals |
| Parallel builds | yes, inside `build` | yes, inside `build`, with conflict analysis |
| Claude Design | brief, link, full cache (`design`) | brief (`spec`), link, lazy cache (`design ds`) |
| Generated expert skills | no | yes (`team`) |
| Bug triage workflow | no | yes (`fix`) |
| Best for | getting an app working | a codebase several people maintain |

Start here. Move to `ck-code` when the task list outgrows one file or more than one
person is planning work.

### Moving up

Nothing is stranded — install `ck-code` and run this inside the project:

```bash
/ck-code:migrate
```

It turns `_ck-code-lite/tasks/PLAN.md` into epics and stories (proposing a grouping you confirm first,
seeded by your areas) and splits `_ck-code-lite/docs/ARCHITECTURE.md` and `_ck-code-lite/docs/areas/` into
`_ck-code/docs/architecture/`. Statuses, acceptance criteria
and ticked boxes carry over, so finished work stays finished. The lite files keep every line
under a superseded banner, the plan's with the full `T-NN → EE-SS` map, the whole conversion lands in one revertable commit, and
you are offered the `enabledPlugins` swap at the end. There is no path back — decide with
the table above.

## Design principles

- **Two files, hand-editable.** If you can't fix the plan with an editor, the format is wrong.
- **Scripts do the bookkeeping.** Anything with one right answer — readiness, waves, a status
  move, the next ID — is a `ck-lite` call, not a reasoning step.
- **Gates over process.** Four checks that catch real defects, and nothing else mandatory.
- **Never guess a command.** `(none)` is a valid answer; an invented npm script is not.
- **Append, never rewrite.** Re-running `start` adds tasks; it never clobbers your edits.
- **Isolate expensive output.** QA runs somewhere else and comes back with a verdict.
- **Leave no disk behind.** A merged worktree is removed as it lands; one you keep sheds its
  rebuildable build output (`target/`, `node_modules/`, …) through `ck-lite-reclaim` and keeps
  its source — a Tauri `target/` alone can be 5–20 GB per worktree.
- **Sub-sessions lose nothing** — when the desktop app starts side sessions from a run, their
  finished work is merged into the branch you are on, tested, then each session is archived.
  `ck-lite-sub check` must first prove every commit landed and no file is unsaved, whatever
  branch the session worked on. A conflict, unsaved files, an open PR or a session still working
  keeps it open, and the report says why. Merging never targets the trunk; the app may still ask
  you to approve an archive.
- **Cheap to filter.** Commands are written in the long `pnpm run test` form so an optional
  [RTK](https://github.com/ckandrinirina/rtk) hook can compress their output. Never required,
  never hardcoded — see `references/rtk.md`.

## License

Proprietary © 2026 ckandrinirina. All rights reserved. Free to install and use; modifying, forking for redistribution or republishing needs written permission. See [LICENSE](LICENSE). Versions released before this license remain under MIT.
