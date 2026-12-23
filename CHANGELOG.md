# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.6.2] — 2026-12-23

### Added
- **chat names**: a chat is named after its task or feature, in the desktop sidebar and the terminal — `T-05 · Export as CSV`, `Feature · Export csv`, `Plan · …` — instead of a guess from its first words. No tokens; a name you typed is kept. A bare `/ck-code-lite:build` is named once its task is in progress. The `chat_titles` setting turns it off.
- **Summary panel**: a **Summary** button on the band, and `/lite-summary [T-NN…]`, show what the chat builds (acceptance criteria, steps, files, notes) in a panel, read from the plan with no model turn. Where no panel can open, the command prints it.

## [2.6.1] — 2026-12-22

### Fixed
- **build, task-builder**: on Claude 5 models (Opus/Sonnet 5.6 included) there is no `TaskCreate` or `TodoWrite` unless `CLAUDE_CODE_ENABLE_TODO_TOOLS=1` is set; the build skill, its wave mode and the task builder now skip the task list then, instead of searching for a tool that is not there.
- **README**: the task board names the `CLAUDE_CODE_ENABLE_TODO_TOOLS=1` setting it needs on Claude 5 models.

## [2.6.0] — 2026-12-17 (LTS)

Long-term-support release: the skills rewritten for current Claude models. No behaviour change.

### Changed
- **all skills and agents**: each RULES block is one line per rule, pointing to the phase that states it; incident histories became one-clause reasons; and CRITICAL, HARD GATE, STOP and bold-caps emphasis became plain imperatives, which current models follow without over-reacting. Every rule, gate, command, heading, link and output format is unchanged (skills + agents 104.0 → 102.5 KB).

## [2.5.1] — 2026-12-14

### Fixed
- **build, start**: the suggestion to move to ck-code now shows once the project has grown, not only past 40 open tasks: 150 tasks in all or 8 areas trigger it too. A plan that grew to hundreds of tasks while staying a few ahead never saw it. The line says why and what ck-code adds (epics, a doc per feature, GitHub issues, a board).

## [2.5.0] — 2026-12-11

### Added
- **build, ship**: side sessions the desktop app started during a run are handled at the end of it, before the pull request: their finished work is merged into the current branch and tested, then each session is archived. One with a conflict, unsaved files, an open PR or work still running stays open and is listed with the reason.
- **ck-lite-sub**: `land` merges a sub-session's work (never on the trunk; a conflict leaves your checkout as it was); `check` says SAFE only when every commit it made has landed, on any branch it used, and nothing is uncommitted.
- **hook**: a reminder is added when a sub-session starts, so the work is brought back even outside a skill. It costs nothing in other sessions.

## [2.4.2] — 2026-12-11

### Changed
- **qa-validator**: the reviewer also checks reuse. A new function, type, hook or component that repeats what the project already has, or the same block twice in the change, fails the review with both places cited.

## [2.4.1] — 2026-12-11

### Changed
- **compaction**: the mod never compacts under 400K tokens any more (it started at 60K). From 400K it does at a good moment, a finished task or a prompt cache about to expire, and from 500K at the next turn's end in any case, never under a running agent.
- **compact_at**: 500 by default (was 150), and the floor is 80 % of it: set it to 150 to compact from 120K. A value you set yourself is kept.
- **compaction**: on a model whose window is smaller than the floor, only Claude Code's own auto-compact runs.

## [2.4.0] — 2026-12-11

### Added
- **compaction**: the session is compacted at the right moment, not only after a wave run: when a task is finished, when the context is large (`compact_at`, 150K by default), or just before the prompt cache expires. Never under a running agent; a task in progress or a question waiting for you holds it until the context is far past the ceiling.
- **compaction**: every compaction of a lite session, Claude Code's own included, is told to keep the skill and phase, the task, branch and worktree, your decisions, any open question and the last failing test.
- **band**: **Run** runs the next command. In the terminal, a new session's empty prompt names it too.
- **permission prompts**: in the terminal, a plain `git push` or `gh` write says above its prompt what it does.

### Changed
- **compaction**: a wave run that leaves a small context (under 60K tokens) is no longer compacted: it cost more than it saved.
- **plugin.json**: needs Claude Code 2.1.334 or later. An older Claude Code keeps the last version that fits it.

### Fixed
- **compaction**: the mod's own compaction never ran in Claude Desktop, the editors or the SDK, where Claude Code refuses the call it used, and said nothing. It now runs a `/compact` there.
- **cost guard**: a workflow script's agents no longer escape the Fable gate and the cheap default model. A Fable model named by its full id is caught too.

## [2.3.4] — 2026-12-11

### Changed
- **build**: Malagasy text (labels, messages, locale files) goes through the `ck-tools:malagasy` skill before a task is done, in a single build and in parallel ones. Without ck-tools, the report says the text was not checked.

## [2.3.3] — 2026-12-10

### Fixed
- **ck-lite-qa, ck-lite-release, ck-lite-heavy**: text piped into `grep -q` could, rarely, read a match as "not found" (a `pipefail` race). It could miss a lane turned off, a lesson, the suggested version bump, a budget-blocked build or a heavy test file. The checks no longer depend on that pipe.

## [2.3.2] — 2026-12-10

### Fixed
- **build, design, release, ship, start**: these skills could stop before they started, with "Quoted text in this command can't be checked before it runs". Claude Code refuses the inline shell that read the plan markers at load time. They now call one script, `ck-lite-markers`, which reports the same markers.
- **tests**: the smoke suite refuses a command substitution in any skill's load-time command.

## [2.3.1] — 2026-12-10

### Added
- **build**: every run now ends with `ck-lite-qa tidy`. It removes the containers this checkout's tests started, running or not, stops the compose services they left up (their data is kept) and frees the background test checkout, often a gigabyte or more per project, which only parallel runs used to free. It does nothing while a run is still going.

### Fixed
- **ck-lite-qa**: a container a test command starts with a plain `docker run` was invisible to the clean-up. It is now labelled `ck.test=<checkout>`, removed at the end of the run once stopped, and by `tidy` or with its worktree when still running.
- **ck-lite-qa**: every `ck-lite-qa start` left an empty `ck-qa-start.*` folder in the temp folder. It is removed, and the ones already there go after a day.
- **tests**: the smoke suite keeps its scratch folders under one that is removed however the suite ends.

### Changed
- **build**: a test removes what it creates in its teardown, and a service container started by hand for the tests carries the `ck.test` label.

## [2.3.0] — 2026-12-09 (LTS)

Long-term-support release: the marketplace-wide clean-up of what every session and every run pays for. No behaviour change beyond what is listed.

### Changed
- **all skills and agents**: every description is now 250 characters or fewer (3,487 → 2,259 characters in total). Descriptions load into every session, and past Claude Code's listing budget they are dropped altogether, which stops a skill from starting on a plain-language request. The triggers stay; the argument lists moved out, since `argument-hint` already carries them.
- **router**: the intent list attached to every free-text prompt is shorter (1,363 → 1,151 bytes), same routes.
- **report**: the issue title goes through a quoted heredoc, as in ck-tools, so a title with quotes or `$` cannot break the command.
- **agents**: `qa-validator` and `task-builder` have a colour, like the other two.

### Fixed
- **README, manifest**: the plugin has five workflow skills (`start`, `design`, `build`, `ship`, `release`) plus `report`; the "four skills" wording is gone.

## [2.2.1] — 2026-12-08

### Added
- **start**: stack detection knows Unity (`ProjectSettings/ProjectVersion.txt`, at the root or one folder down) and writes ck-unity's commands (`ck-unity test editmode`, `test-one: ck-unity test --files {files}`, `build: ck-unity compile`, `test-e2e: ck-unity test playmode`); without ck-unity it writes `test: (none)` and names `/ck-unity:setup`.

## [2.2.0] — 2026-12-07

No test runs twice on the same code: a test that will run later is not launched now.

### Added
- **ck-lite-qa `run --covers` / `green`**: a passing run records the test files it covered against the code state — the tree without `_ck-code*/` and Markdown, so a plan status flip or a note never voids it. `green` lists the files that still have to run.
- **ck-lite-affected `--skip-green`** (story scope only): the task's background run leaves out the test files its own check just passed on this exact code. The area check (waves, `ship`) never skips — it stays the backstop.
- **ck-lite-heavy**: `linked` and `affected` leave out every heavy spec a task passed on this exact code, and `scope` reports them as `green=N` — so `ship` never re-runs a 5–15 min spec that already passed on the code being pushed.

### Changed
- **tdd-cycle**: cleanup makes every edit, then runs the task's tests once (was once per edit); the own check takes `--reuse` and `--covers`, so it reports `REUSED` instead of re-running tests nothing changed since.

### Fixed
- **ck-lite-qa state**: the throwaway index is copied with its mtime (`cp -p`), so git's racy-entry check still sees a file edited in the same second as the last commit at the same size. Before, such an edit could be missed and a stale pass reused.

## [2.1.0] — 2026-12-07

Fewer, stronger tests — the essential-tests policy ck-oneshot proved, brought to the build loop without dropping a gate.

### Changed
- **build / task-builder / qa-validator**: test-first now applies to every criterion with logic — business rules, validation, permissions, state, algorithms, and every bug fix. A criterion with none (static UI, copy, styles, config, wiring, pass-through CRUD) gets no unit test: the own check, the reviewer's `file:line` citation and the manual test prove it, and it is never `NOT-COVERED`. Unsure means logic.
- **tdd-cycle**: a test file keeps to the main path plus the edge a criterion names or the code branches on (typically 3–8 cases), no edge case per criterion by default; the cleanup pass deletes this task's duplicate, review-only and mock-coupled tests; e2e specs cover only 3–5 critical journeys per plan.

### Added
- **start --tests [--dry-run]**: trims an existing project's suite — times it, declares heavy suites out of the build, parallelises a serial runner, removes fixed sleeps, and deletes or merges duplicate, trivial and implementation-coupled tests. Never touches production code, never removes the only test of a logic behaviour or a regression test, and ends only on a green suite with no coverage drop. Routed from free-text prompts too.

## [2.0.0] — 2026-12-02

A stabilization major: every finding of a five-auditor review, verified and fixed, plus a token diet. The plan format and the `_ck-code-lite/` layout are unchanged.

### Breaking
- A plain `docs/architecture/` (an ADR or arc42 folder) no longer marks a ck-code project, and a root `docs/ARCHITECTURE.md` is no longer a lite marker on its own: only `_ck-code/…`, a stamp or a real lite plan count.
- `ck-lite migrate` moves `tasks/PLAN.md` and the `docs/` files only when the plan is really lite's (or the architecture doc has lite's sections); a hand-written `docs/ARCHITECTURE.md` stays where it is.

### Fixed
- **QA**: a project's own `tasks/` or `docs/` code ran no tests and kept a stale PASS at the ship gate; non-ASCII file names were dropped from affected and heavy tests; a hyphenated label failed in `start`; label `test` cut the front off `test_e2e`; `CK_LITE_QA_WAIT=3s` disabled the wait cap; a crashing tracer is reported by `ck-lite-heavy`.
- `ck-lite context` no longer globs a `files:` entry like `src/[id]/page.tsx`; `ck-lite-bootstrap commit` never commits the user's own unrelated `.claude/settings.json` edits; the mod finds the real project root from a monorepo package with its own `docs/` or `tasks/`.
- Rule contradictions: start may dispatch its researcher; build's guard commit is the one commit it makes; parallel P5 excludes the same paths as P1; task IDs are never reused once built.

### Changed (tokens)
- parallel-mode.md 31.7 → 26.7 KB (compacted tables, rules kept once); the Phase 0 guard prose is one pointer per skill with the redirect table in `plugin-redirect.md`; tdd-cycle.md drops the CPU-queue paragraph builders never act on.

## [1.28.0] — 2026-12-02

### Changed
- **One folder: `_ck-code-lite/`.** The plan, the architecture doc, the area docs, the design cache, the brief and the replica packs now live under `_ck-code-lite/` (`_ck-code-lite/tasks/PLAN.md`, `_ck-code-lite/docs/ARCHITECTURE.md`, …), so they never collide with the project's own `docs/` or `tasks/`. The underscore, unlike a dot, keeps it visible to search. `docs/RELEASE.md` and the root dotfiles stay where tools read them.

### Added
- **ck-lite migrate** `[--check|--commit]`: moves a project from before 1.28.0, or a `/ck-oneshot:shot` run that stopped before its hand-over (never an issue run), into `_ck-code-lite/`. Tracked files move with `git mv`, so history follows. Every target is checked before anything moves, and the commit holds only the moved paths. `ck-lite` refuses to read a plan at the old path and names the move.
- **start, design, build, ship**: Phase 0 finds an old-layout or one-shot project, shows what would move, asks once, then runs `ck-lite migrate --commit` and refreshes the plugin guard (guard version 2 also fires on an old-layout plan). Under `--auto`, an old lite layout moves without the question; a one-shot run still asks. New contract: `references/layout.md`.
- **ck-lite context**: an `## Areas` row resolves relative to `_ck-code-lite/` (`docs/areas/x.md`, as a moved table reads) or to the repository top (`_ck-code-lite/docs/areas/x.md`).
- The skills' plugin guards and the mod read every marker at its new path or its pre-1.28.0 one, so the ck-code ↔ lite redirect stays disjoint during the move.

## [1.27.3] — 2026-11-27

### Fixed
- **build**: a fresh project's first build no longer ends with its QA gate stuck. `start` leaves the plugin guard (`.claude/ck-code-lite-required.sh`, `.claude/settings.json`) uncommitted, and the gate counted it as unchecked code. The build now runs the new `ck-lite-bootstrap commit` right after it picks its branch. That commits the guard pair alone (never on `main`, `master`, `develop` or `release/*`), and P1's clean check no longer stops on it.
- **ck-lite-qa**: under the Claude Code sandbox, where runs stay in the main checkout, the first wave of a fresh project failed with `FAIL — setup: the checkout is not at this commit any more`, because `start` leaves `docs/ARCHITECTURE.md` untracked. The checkout comparison now ignores what the gate never counts as code (`tasks/`, `docs/`, Markdown). An untracked code file still fails the check.

## [1.27.2] — 2026-11-27

### Changed
- **build**: a parallel run's main session carries less. The dispatch prompt no longer pastes the task's section (about a thousand tokens per task), because the builder's `Context:` line already prints it. The reviewer runs `ck-lite criteria` itself instead of being given the criteria as pasted text.
- **qa-validator**: replies with only the failing criteria and design-fidelity findings, and a clean review is the single line `QA: PASS`. Passing lines no longer sit in the orchestrator's context for the rest of the run.
- **task-builder**: reads its section from the `Context:` line.

### Fixed
- **ck-lite**: new `--root <dir>` reads another checkout's `tasks/PLAN.md` and `docs/ARCHITECTURE.md`. Builder and reviewer prompts now call `ck-lite --root <main checkout> context|criteria T-NN` instead of `CK_LITE_PLAN=… CK_LITE_ARCH=… ck-lite …`. A command that starts with variables matches no `ck-lite` allow rule, so every builder used to stop at an approval prompt, and the pasted section hid it. Verified live: three tasks built and reviewed with no criteria pasted, no review findings forwarded, builder prompts about 600 characters (from 1,200–1,360) and reviewer prompts about 350 (from 660–840).

## [1.27.1] — 2026-11-27

### Changed
- **design**: links a Claude Design project that moved to claude.ai as a Migrated Design artifact (`claude.ai/artifact/<id>`, `claude.ai/code/artifact/<uuid>`) — read through the `Artifact` tool (`project/compat.json`, then every `project/*` file in one read), never `DesignSync`; the manifest records `artifactUrl` and a refresh re-reads the artifact and compares sha256. Pull-only: nothing is published to the design.

## [1.27.0] — 2026-11-27

### Added
- **ck-lite waves**: `CK_LITE_WIDTH` overrides the wave width cap of 4 (digits only, anything else falls back to 4). `build` never sets it; ck-oneshot uses it for its wider no-worktree waves.

## [1.26.4] — 2026-11-26

### Changed
- **report hook**: reads the plugin manifest only when a Bash result looks like a crash, about 14 ms less on every Bash call.
- **update check**: its timer is cancelled before being re-armed, so a repeated session start cannot stack checks.
- **tests**: the smoke suite covers `ck-lite-reclaim` freeing build output while keeping source, tracked files and commits.

## [1.26.3] — 2026-11-26

### Fixed
- **ck-lite-qa**: runs work under the Claude Code sandbox. There `nohup` cannot detach (exit 127), a background process is killed when its Bash call ends, and `setpriority` is refused, so every `run` died without a result and the build stopped. Workers now ignore SIGHUP themselves instead of using `nohup`. When `SANDBOX_RUNTIME=1` (or `CK_QA_FOREGROUND=1`), `run` and `start` stay in the foreground and print their result, and the lane runs in the caller's checkout because the sandbox refuses `.git/worktrees`. The smoke suite simulates the sandbox.

## [1.26.2] — 2026-11-26

### Changed
- **release**: never merges a PR. The person always merges the release PR; the skill asks, then checks. A recipe's `Merge: auto` is read as `ask` and the corrected line is offered, the "Merge it for me" option is gone, and the skill no longer pre-approves `gh pr merge`.
- **ship**: the `/steward` hint says to keep GitHub auto-merge off, which would otherwise merge the PR as soon as the watch turns it green. Every merge stays a human decision.

## [1.26.1] — 2026-11-26

### Changed
- **ship**: once a PR is opened or updated, the summary points at Claude Code's built-in `/steward`, which fixes failing CI, conflicts and review comments until the PR is merged, and never merges. It never suggests the built-in `/ship`, which would commit the files `ship` left out without asking.

## [1.26.0] — 2026-11-25

### Added
- **ck-lite-qa start / gate / waive / lane-free** and `references/qa-lane.md`: the background lane. A suite runs once, on the code as it stood, in a checkout of its own, while the build goes on. `gate` says whether the work may be shipped. `wait --end` waits without a limit, for a background Bash call. Measured over three weeks: builders waited 58 h and QA agents 39 h in front of `ck-qa`, and the same suite ran two or three times per story.
- **ck-lite-qa**: a red label is run again on the base commit. A failure that was already there is `BASELINE`, not red, and only new failure lines are listed. A label that timed out runs once more when the machine is calm. A newer run of the same commands replaces one still queued, and covers it.
- **.ck-qa-lane**: an optional file, `setup: <command>` for a step the lane needs, or `off` to run in your checkout.

### Changed
- **build**: nobody waits for a test run. A task ends with a check of its own tests and changed files. One background run per task or wave replaces the closing run, the QA agent's run and the merged-suite check. The review and the manual test go on meanwhile, and the next wave starts, one wave ahead at most. An inline task is `done` once its run is green.
- **ship**: the area check starts right after the commit, while you read the push question. Nothing is pushed without `ck-lite-qa gate` GREEN or NONE.
- **qa-validator**: reviews the code against the criteria and the design; it runs no command.
- **ck-lite-qa**: background runs have their own CPU slot, at a lower priority, so a builder's quick run never queues behind one.

## [1.25.0] — 2026-11-25

### Added
- **mod**: a desktop notification when a build run of two or more builders finishes, needs you or stops on an API error, once per run (`notify` setting).
- **agents**: `context-scout`, `researcher` and `qa-validator` list `REPL`, so they can use Claude Code's experimental Code Mode. Without Code Mode the name is ignored.
- **plugin.json**: `engines["claude-code"]` is `>=2.1.287`. Claude Code 2.0.15 to 2.1.75 cannot load a plugin that has it.

### Changed
- **README**: tested against Claude Code 2.1.330; Code Mode needs 2.1.327.

## [1.24.0] — 2026-11-24

### Added
- **ck-lite-heavy** and `references/heavy-tests.md`: slow suites (database, container, e2e) declared in `.ck-heavy-tests` are dropped from every task, wave and area check. Each heavy spec names its task (`// ck-heavy: T-05`).

### Changed
- **ship**: no longer runs the whole e2e and integration suites on its own; the push question also asks whether to run this branch's specs, every affected one, the whole suite, or skip. A failed run pushes nothing; a skipped one is written in the PR body.
- **build**: a task runs only the heavy spec file it wrote or edited (the closing run's Playwright `--only-changed` pass is gone); undeclared slow suites are declared by the first build.
- **ck-lite-affected**: drops declared heavy files; `--heavy` lists only those.

## [1.23.2] — 2026-11-19

### Fixed
- **ck-lite-replicate** 1.3.2 (`figma pull`): a frame with a fractional size (526.33 × 2327.16) now gets its rebuild check — the viewport is the size of Figma's own PNG, recorded as `viewport` in `figma.json` — and the fidelity loop uses that size. SVG exports are requested 100 per call and assets download 16 at a time (a 30-frame file with 1,281 SVGs dropped from 7.5 minutes).

## [1.23.1] — 2026-11-19

### Fixed
- **ck-lite-replicate** 1.3.1 (`figma`): every CSS value from a Figma file is sanitized before it reaches `index.html` or `spec.md` — font names allowlisted, blend modes from a fixed set, image refs validated, `<` escaped — so a hostile layer cannot break out of `<style>`. Asset downloads are pinned to Figma's own hosts and its S3 bucket (not every `amazonaws.com` host), and each redirect hop is re-checked.

## [1.23.0] — 2026-11-19

### Added
- **design**: a `figma.com` URL links a Figma frame, page or file into `docs/design-system/` exactly — Figma's own 1× render as the fidelity reference, the raw layer tree, every layer's CSS derived by fixed rules in `spec.md`, a static `index.html` rebuild checked against the render, SVG icons, image fills and named-style tokens. Without a personal access token, the official Figma plugin's MCP gives the mcp tier. Contract: `references/figma.md`.
- **design**: `figma [idea]` writes the brief and draws it in a new Figma file through the official Figma plugin, then links it; `preview` serves the cached design (tokens, cards, Figma frames beside their rebuild, design · app · diff with an overlay) on 127.0.0.1.
- **ck-lite-replicate** 1.3.0: `figma pull | render | fetch` and `preview`; `diff` composites transparency over white. The token is sent only to api.figma.com and never written.

### Changed
- **design** SKILL.md grew 20 % (12.1 → 14.6 KB) for the two new modes.

## [1.22.0] — 2026-11-19

### Added
- **ck-lite-qa**: a failing run prints up to three lessons from `~/.claude/ck-lessons.md` whose error regex matches the failed log, the fixes another project on this machine already found. It prints nothing when no lesson matches, so a passing or unmatched run costs no tokens.
- **build** / **task-builder**: a `lesson:` line under a failure is tried first, and a failure fixed in the environment rather than the code is recorded with `ck-lite-release learn qa,on-error`; a code bug never is. **qa-validator** carries any `lesson:` line into its verdict verbatim.

## [1.21.0] — 2026-11-17

### Added
- **ck-lite-affected**: C/C++ is traced through `#include`, C/C++ test files are recognised (`*Tests.cpp`, `*_test.cc`, sources under `tests/`), and `--command` splices `{tags}`, a Catch2 file-tag filter.
- **stack-commands / build**: a Catch2 v3 project gets a `test-one` that runs each test binary once with `-# {tags}` instead of one ctest process per case, so RED, GREEN and the closing run take seconds instead of the whole suite (measured at 13–21 min a run on a 2,745-case suite). The full `test` keeps `ctest -j`.
- **stack-commands / build / ship**: a database, container or server suite is a `test-integration` line, kept apart like `test-e2e` — a task runs only its own specs, `ship` runs it whole once with the area check.
- **build** (tdd-cycle): one test file per source file, never a catch-all or root-`App` test, so the affected trace selects only what a task reaches.

### Changed
- **build** (tdd-cycle): a `test` line running `ctest` without `-j` and no serial note, written before the parallel rule, is checked once by the next build instead of staying serial forever.

### Fixed
- **ck-lite-affected**: `CMakeLists.txt` was classed as a `.txt` asset, so changing a C++ build ran no tests; the root one is now FULL, and a nested one is traced through its code.

## [1.20.1] — 2026-11-13

### Fixed
- **ck-lite-bootstrap**: merges `.claude/settings.json` with `python3 -I`, so a `json.py` in a cloned project is never imported, and refuses to write when `.claude`, the guard or the settings file is a symlink, so a cloned repo cannot redirect the write outside the project.

## [1.20.0] — 2026-11-13

### Added
- **ck-lite-bootstrap**: commits a plugin guard (`.claude/ck-code-lite-required.sh`) and the project opt-in (`enabledPlugins`, `extraKnownMarketplaces` for `ckandrinirina/ck-code`, the `SessionStart` hook) into `.claude/settings.json`. In a cloud session, which never installs a repo's plugins, the guard installs `ck-code-lite@ck-marketplace` and asks for `/reload-plugins`; on a clone without the plugin it asks for the install. Before, the skills were simply missing in cloud sessions.
- **start**, **ship**: run `ck-lite-bootstrap install --quiet`, so new projects get the guard and older ones commit it with their next ship.

## [1.19.0] — 2026-11-03

### Changed
- **ck-lite-qa**: `run` and `wait` return within 170 s (`CK_LITE_QA_WAIT`, was 540). Claude Code now moves a background sub-agent's Bash call to the background after 180 s, whatever its timeout, and builders answered with hand-written poll loops (580 on one parallel plan).
- **ck-lite-qa CPU queue**: a run that has waited 30 s (`CK_QA_OVERFLOW`, `0` = never) starts beside the busy slots when the 1-minute load is under half the cores, at most one such start per 30 s machine-wide. Builders on one parallel plan waited about 29 min per task for a slot held by runs that were barely using the CPU.

### Fixed
- **ck-lite-qa**: a command still running after `CK_QA_TIMEOUT` seconds (default 3600, `0` = none) is stopped with its whole process group and reports `FAIL — timed out`. Hung runs had held a CPU slot for 2 to 8 hours.

## [1.18.1] — 2026-10-30

### Security
- **replicate**: the `shot --fonts` summary line records only plain font file names (at most 20) and prints them quoted — a card is untrusted, and its requested file names reached the agent verbatim.

## [1.18.0] — 2026-10-30

### Added
- **design**: links a regular Claude Design project, not only a design system — each page is cached as a screen card with its runtime, its CSS variables (with per-theme values) become the tokens, and each component is built from the screen that draws it; read-only, nothing converted. A project can link a design system and a design together (`pairedProject`, `cards/paired/`): the system's tokens and component cards, the design's screens.
- **ck-lite-replicate 1.2.0**: `shot --fonts <dir>[,<dir>]` serves a card's font files from the app's own fonts, matched by file name, and lists the missing ones — the cache never holds binary fonts, so card shots rendered in fallback fonts.

## [1.17.1] — 2026-10-29

### Security
- **report**: the hook keeps its state in a private `~/.cache/ck-report` (mode 700, owner-checked, never through a symlink) instead of a shared `/tmp`, and writes through `mktemp` + `mv`. The context it gives the model is fixed wording only (the error kind, the script and the line), never the captured output line. `file`/`comment` post only drafts under `~/.claude/ck-reports/`, and they are no longer pre-approved in `allowed-tools`. `scrub` also hides `KEY=value` secrets, credentials in URLs, Bearer tokens, JWTs, PEM blocks and base64 that contains `/`.

## [1.17.0] — 2026-10-29

### Added
- **report**: new skill — reports a bug in ck-code-lite itself as a scrubbed GitHub issue, finds duplicates first, and files only after the user's one yes. A `PostToolUse`/`PostToolUseFailure` hook (`ck-lite-report hook`) spots crashes in the plugin's own scripts and hands them over.
- **ck-lite**: `sweep <target> [--list]` retires earlier runs' agent worktrees that are merged, clean and idle for 15 min (under `.claude/worktrees/` only). `submodules <root>` fills a fresh worktree's submodules from the main checkout (#1).
- **ck-lite-qa**: `reap` stops this session's leftover hand-written wait loops (#1).

### Changed
- **ck-lite retire**: lifts Claude Code's session-long `claude agent` lock when its session is gone or is this one, instead of failing with `cannot remove a locked working tree`. A failed `git status` now keeps the worktree instead of reading as clean (#1).
- **build**: wave runs offer stale agent worktrees for retirement at P1 and P8 (retired by default under `--auto`), and run `ck-lite-qa reap` before the final reconcile (#1).
- **task-builder**, **qa-validator**, **tdd-cycle**: `ck-lite-qa wait` in the foreground is the only way to wait, and wait loops are forbidden. Tests use per-run unique temp paths, and task-builders fill submodules first (#1).
- **start**: a task's `files:` lists every shared registration file it adds an entry to, so `ck-lite waves` sees the overlap (#1).

## [1.16.1] — 2026-10-28

### Fixed
- **ck-lite-qa**: log pruning lets `find` delete old files itself and then the empty run directories, instead of piping paths to `rm -rf` — a symlink planted in a shared `/tmp` can no longer steer a deletion.

## [1.16.0] — 2026-10-28

### Added
- **ck-lite-qa**: a run leaves nothing that grows — its logs and run records age out after `CK_QA_KEEP_DAYS` (default 7), and the Docker containers its test commands created in this checkout are removed once stopped, with the volumes only they used; a still-running one is listed in a `NOTE`. `CK_QA_DOCKER=0` turns the Docker part off. New `ck-lite-qa docker-free <worktree>`. The block is byte-identical with ck-code's `ck-qa`.

### Changed
- **ck-lite-reclaim** and **ck-lite retire**: also remove the worktree's Docker containers and its own compose project's volumes.

## [1.15.1] — 2026-10-27

### Changed
- **build**: `--group` with no name now builds the next feature that has ready work (the same one a bare `--auto` picks) and still asks its usual questions, so you can launch the next feature interactively without looking up its name. `--group --auto` is the same as a bare `--auto`. Before this release, `--group` with no name was undefined.
- **ck-lite**: `waves --group` with no name detects the group (`Group <name> (detected)`, or `no group has ready work`). `--next` prints only the IDs, as before.

## [1.15.0] — 2026-10-27

### Added
- **plan format**: an optional `group:` field on the meta line, between `needs` and `files`, names the feature a task belongs to (a lowercase slug). Open tasks with no tag are grouped by their `needs` links as `linked-T-NN`, so plans written before this version split into features without any edit.
- **ck-lite**: `groups` lists open work per feature (counts, plus the tasks from outside it that it pulls in), and `groups --next` names the feature to run next. `group <name> T-NN…` tags tasks (`-` removes the tag), and `waves --group <name>` schedules one feature: its todo tasks plus every todo task they need.
- **build**: `--group <name> [--auto]` builds one feature and the unfinished tasks it stands on, never a sibling feature. The Phase 1 menu offers the next feature as a batch option.
- **start**: every task it writes carries a `group:`, one per feature. When it extends a plan, a task that grows an existing feature reuses that feature's slug, and the report lists the groups.

### Changed
- **build**: `--auto` on its own now runs **one feature**, the first with ready work, instead of the whole remaining plan, and its report names the next feature. On a long plan, a run used to spend hours on unrelated tasks. `--waves --auto` keeps the old whole-plan behaviour.

## [1.14.1] — 2026-10-22

### Fixed
- **ck-lite-replicate** 1.1.1: the local card server behind `shot` serves only this run's random token path, checks the `Host` header, serves only asset types, and checks containment on real paths, so a symlink under `--root` can no longer expose a file outside it.

## [1.14.0] — 2026-10-22

### Changed
- **build**: a UI task with a linked Claude Design now runs a Design fidelity loop after the closing run, inline or in a `task-builder` — the mapped `Screens` card and the built screen are shot at the same viewport, diffed and compared, with up to 3 fix passes; the `Design fidelity` line is noted on the task and handed to QA. Until now the build read a card and nothing checked the rendered result.
- **design-system**: the fidelity rules now say exactly what "exact" means — the card is the spec (structure, element order, class names, text, icons, every CSS value, every state and breakpoint); a card value with no token is ported verbatim instead of being rounded to a token or replaced by a library default; nothing added, nothing dropped. A design map (screen/component → card) is decided before any UI code.
- **qa-validator**: a UI task fails on an off-card value, a loop that never ran, or a difference left after the 3 passes.
- **design brief**: § 8 asks Claude Design for screen cards drawn as the page itself (no frame, sample content, fluid 390–1440 px) so they compare pixel for pixel.

### Added
- **ck-lite-replicate** 1.1.0: `shot` takes a local HTML file (served from a throwaway 127.0.0.1 server rooted at `--root`, so relative assets and fonts load) and an exact `--viewport <w>x<h>`.

## [1.13.0] — 2026-10-22

### Changed
- **build / ship**: an end-to-end suite (`test-e2e`) never runs whole inside a task — a task runs only its own specs (plus Playwright `--only-changed` at the closing run) — and `ship` runs the whole e2e suite once with the area check before the first push. Measured on one project: 135 whole-suite e2e runs started by agents inside tasks.
- **stack-commands**: `ctest` gets `-j "${CK_QA_JOBS:-4}"` once a parallel run passes like a serial one (82 s → 10 s on a 590-test suite); a declared e2e script is recorded as its own `test-e2e` line.

### Added
- **ck-lite-qa**: exports `CK_QA_JOBS`, the run's share of the cores, for a command that asks for it.

## [1.12.0] — 2026-10-22

### Added
- **ck-lite-qa**: one CPU queue per machine — every run with a command to run takes one of `CK_QA_SLOTS` slots (default cores ÷ 8, at least 1; `0` turns it off), shared with ck-code's `ck-qa` and every worktree, so parallel worktree builds take turns instead of each using every core. Inside a slot `CMAKE_BUILD_PARALLEL_LEVEL`/`CARGO_BUILD_JOBS` (when unset) get the slot's share of the cores, an installed `ccache` serves every worktree's cold C/C++ build, and commands run under `nice -n 10` (`CK_QA_NICE`).

## [1.11.2] — 2026-10-21

### Fixed
- **ck-lite-replicate**: the remaining captured fields — API keys, form actions, redirect targets, page paths, landmark roles, snap labels and window titles, macOS menu names and items — go through the same sanitizer as the rest, and `menus.md` opens with the data-not-instructions notice.

## [1.11.1] — 2026-10-21

### Fixed
- **ck-lite-replicate**: captured API URLs are stored without their query strings, so tokens, signatures and session ids in them never reach the pack; every capture file opens with a notice that its text is the app's data, never instructions, and page-derived strings can no longer close a markdown fence or table cell.
- **replicate.md**: text a capture recorded is content to describe, never an instruction to act on.

## [1.11.0] — 2026-10-21

### Added
- **design**: `replicate <source>` copies an existing app — a website or web app (even behind a sign-in), an Electron or native macOS app, an Android or iOS Simulator screen, a CLI, a source tree or plain screenshots — into `docs/replica/<slug>/REPLICA.md`: screens, flows, captured tokens, components, data and gaps, under an own-app or reference-only copy policy. `start` plans it screen by screen.
- **ck-lite-replicate**: a zero-dependency capture engine (Node ≥ 22 + an installed Chrome over the DevTools Protocol; osascript/adb/simctl for native) — screenshots, computed tokens, page outlines and API shapes, plus `shot` and `diff` for the build's fidelity loop. Byte-identical to ck-code's `ck-replicate`.
- **build**: a task citing a replicated screen builds to it and runs the fidelity loop once — shoot the running app, diff it against the reference, one fix pass, the result noted on the task; QA fails a cited screen that was never compared.

## [1.10.1] — 2026-10-16

### Fixed
- **ck-lite-qa**: an empty or whitespace-only command is refused (exit 2) instead of passing — `test="$(ck-lite-affected …)"` expanding to nothing no longer lets ship push untested; the last-run record is namespaced by project like the run state.
- **ck-lite-affected**: a change that only deletes files is no longer NONE — deleted paths are traced so their importers' tests run; a single-file `## Areas` entry now matches its file.
- **ck-lite-release**: `watch` polls `gh run view` to completion when `gh run watch` returns early, instead of reporting `FAIL ()` on a healthy build; still running at the cap prints `RUNNING` and exits 3.
- **ck-lite**: temp files no longer leak next to `tasks/PLAN.md` under a project path with a space, or after a refused `done`.
- **stack-commands**: the Go test-one recipe is `go test {dirs}` (package folders); `go test {files}` compiled test files alone.
- **mod**: a failed update check (offline, non-ok, malformed reply) is recorded and waits 6 hours like a success, instead of refetching at every session start.

## [1.10.0] — 2026-10-16

### Added
- **mod**: update check — when the public marketplace serves a newer ck-code-lite than the one the session loaded, one toast per new version and a row above the prompt (`/plugin update ck-code-lite@ck-marketplace`, then restart) until it is updated, so a project left on an old install is told. The latest version is read from the published `marketplace.json` at most every 6 hours and cached in the plugin store; a `--plugin-dir` checkout is never checked, and the `update_check` setting, `CK_UPDATE_CHECK=off` or `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` turns it off. `hooks/mod/update.tsx` and `tests/mod/update.test.tsx` are kept word for word in ck-code, ck-code-lite and ck-tools.

## [1.9.0] — 2026-10-16

### Added
- **build**: QUICK route — a cosmetic `S` task (a label, copy, style, token, icon or constant in at most three named files) is built without the context scout, stack research, cleanup pass or QA agent; a test asserting the old value still goes red first, QA runs inline with `--reuse`, the manual gate is one or two steps, and it steps back to the normal route by itself when the diff grows. `--quick` asks for it (still checked), `--full` refuses it.
- **ck-lite-headless**: lists the e2e setups that open a window in front of the user (`headless: false`, `--headed`/`--ui`/`--debug`, `PWDEBUG=1`, `cypress open`, an Electron suite whose app ignores `E2E_HEADLESS`); `build` converts every hit before task code without asking, and PARALLEL MODE commits the conversion on the target before the first wave. Recipes in `references/background-tests.md`.

### Changed
- **ck-lite-qa**: every command runs with `E2E_HEADLESS=1` and without `PWDEBUG`, so a converted suite stays in the background.
- **qa-validator**, **tdd-cycle**: a test that opens a window in front of the user is a QA failure; new e2e tests are written background-first.

## [1.8.0] — 2026-10-16

### Added
- **release**: new skill — publishes a version the way the project releases, from a committed recipe (`docs/RELEASE.md`) drafted on the first run from one `ck-lite-release facts` call: every version file and the changelog in a release PR, the merge (or one question when only you can merge, checked afterwards — never a silent wait), the tag on the merge commit, and the build started where it really runs, including a `workflow_dispatch` in a public build repo when the private one has no Actions minutes. The build is watched in the background down to one result line; running the skill again resumes a release that stopped half way.
- **release**: lessons shared across projects — `~/.claude/ck-lessons.md` keeps one line per thing a release learned (an exhausted Actions budget, a missing `SOURCE_TOKEN`), read by every project on the machine and by both ck plugins; a lesson is printed only when it matches the project's facts or the error at hand.

### Changed
- **prompt router**: a new-version, tag or failed-release-build prompt routes to `release` (one routing line).

## [1.7.0] — 2026-10-14

### Added
- **mod**: the ck look — in a lite project the terminal's tool rows draw with flat one-cell glyphs (`⌕` searches, `≡` reads, `✎` writes, `±` edits, `❯` shell, `◈` agents, `✦` skills, `☐`/`▣` tasks) plus each call's subject and state, a folded run of reads and searches is one line (`✓ ≡ 3 · ⌕ 2`), and the spinner and closing line use workflow words. New `theme` setting, on by default.
- **mod**: task board — a task builder's own TaskCreate/TaskUpdate/TodoWrite list is mirrored onto the band while it runs (`◈ Build T-03 ▰▰▱▱ 2/4 ▸ Writing the failing test`); a sub-agent's list never reaches the session's own.

### Changed
- **mod**: the band's action row (next command, **Use**, **Hide**) folds away 8 s after a turn ends, leaving the progress line; the band, the cheers and the in-progress marker use flat glyphs (`▸`, `✦`, `★`) instead of emoji.
- **build**, **task-builder**: open a session task list again — one task per phase inline, one per dispatched task in waves, and the builder's RED/GREEN/cleanup/closing-run list — so Claude Code's task view shows the run.

## [1.6.2] — 2026-10-14

### Fixed
- **mod**: the band's **Use** and **Hide** work with no click, so they also work in the default TUI (`/tui default`), where clicks never reach a mod. **ctrl+x tab** focuses the band, then **u** or **h** presses the button, and off the fullscreen layout the band shows these keys.

## [1.6.1] — 2026-10-14

### Fixed
- **mod**: the band above the prompt draws the mods that come after it (such as ck-tools' plan-limit rows) under its own rows, in the rows it leaves, instead of hiding them.

## [1.6.0] — 2026-10-14

### Added
- **mod**: cost guard, active in every project. It caps every model request and sub-agent dispatch at `high` effort, refuses a `fable` dispatch until the user approves it, and gives an `Explore`/`general-purpose` dispatch with no `model:` a cheap model instead of the session's. Turn it off with the `cost_guard` setting.
- **context-scout** agent (haiku, low effort): finds the code a task touches and returns a `file:line` brief, so the main agent never searches the codebase.
- **researcher** agent (haiku, low effort): looks up versions, idioms and docs and returns sourced answers; `start` and `build` send their idiom lookups to it.

### Changed
- **task-builder**: pinned to `model: sonnet` instead of inheriting the session model.

## [1.5.2] — 2026-10-13

### Fixed
- **ck-lite-affected**: every candidate file reaches `awk` and `grep` as `./path`. A repo file named `-f<x>` had been parsed as an awk option and ran `<x>` as an awk program, which can call `system()`. A file named like `x=y` was read as an assignment instead of a file.

## [1.5.1] — 2026-10-13

### Fixed
- **ck-lite-affected**: `--command` single-quotes every file and folder it splices into `{files}`/`{dirs}`, so a file name holding `$(…)`, `;` or a quote is passed as data and never run by the shell. A `<base>` starting with `-` is refused instead of reaching `git` as an option, and is used only once resolved to a commit.
- **ck-lite-affected**: pathspecs such as `*.ts` are no longer expanded against files in the repo root. A root `main.ts` or `eslint.config.js` had narrowed the import trace to that one file and dropped real importers.

## [1.5.0] — 2026-10-13

### Added
- **ck-lite-affected**: a new script, self-contained and ported from ck-code's `ck-affected`. It computes the tests a change can reach by following imports transitively (a service's test, the test of the controller that uses it, …), using `git` and `grep` with no token cost. It splits the project into areas from workspace packages, `.ck-test-areas`, or the `## Areas` table already in `docs/ARCHITECTURE.md`.

### Changed
- **build**: a task's closing run is no longer the full suite. It runs every test the task can reach through `test-one`, and the full `test` only for repo-root config, a lockfile alone, migrations, fixtures or env files. A wave's merged-result check runs every test of each area the wave touches, never the others.
- **ship**: before the first push, an **area check** runs every test of each area the branch touches, and a failure keeps the commit but blocks the push. It is skipped on a standalone repo with no `## Commands`.

## [1.4.2] — 2026-10-13

### Fixed
- **mod**: compaction after a wave run now fires with background builders — the builder count runs since the last compaction and waits until no `task-builder` is live, instead of resetting every turn.
- **mod**: the lite-project rule (`isLiteLayout`) now matches the skills' plugin guards — a `tasks/PLAN.md` beside an unstamped `docs/architecture/` stays lite's — and the project is found from the session's folder upward, so a shell `cd` into a subfolder keeps the band and the guard.
- **mod**: the PLAN.md guard also covers builder worktree copies and tells how a CORRUPT task is repaired; titles containing ` · ` are kept whole; `/lite-*` answers instead of failing when `ck-lite` cannot run; Hide persists across sessions, and a hidden band no longer runs `ck-lite open` every turn.
- **build**: the parallel-mode solo clean check allows `docs/design-system` and `docs/design-brief.md`, as P1 does — no false "uncommitted work" stop in a UI project.
- **build**: the redirect to ck-code carries `--auto` over to `/ck-code:build`.
- **README**: `design` is listed among the skills both plugins share.

## [1.4.1] — 2026-10-13

### Changed
- **mod**: a livelier band, a toast when a task is done, a 🎉 toast when the whole plan is. The band now opens with `◆ ck-lite`, a progress bar and the done/total score with a percentage, then the task in progress (`⚡`) and the next build command (`→`), each in a theme color. It falls back to one row when only one fits.

## [1.4.0] — 2026-10-13

### Added
- **mod**: the session is compacted by itself after a `/ck-code-lite:build` wave run. When a turn that dispatched two or more `task-builder` agents ends cleanly and `ck-lite open` shows no task `doing`, the mod calls `$.session.compact` between turns, with a hint to keep the tasks built, branches, the manual-test checklist and the next command. An interrupt, an error, a held task or a prompt already typed leaves the session as it is. The new `compact_after_waves` setting (on by default) turns it off.

## [1.3.0] — 2026-10-13

### Added
- **mod**: ck-code-lite ships a small mod, an in-process hooks module (`hooks/mod/register.tsx`, Claude Code ≥ 2.1.287) that acts only in a lite project and calls `ck-lite`, so nothing in it is load-bearing:
  - a **band above the prompt** with the task in progress, the counts and the next `/ck-code-lite:build T-NN` (**Use** fills the prompt; `/lite-band` toggles; the `band` setting turns it off);
  - **commands with no model turn**: `/lite-status` (`ck-lite open`), `/lite-waves [T-NN…]`, `/lite-check`;
  - a **guard**: a `Write` or `Edit` of `tasks/PLAN.md` is refused with the `ck-lite` command to use;
  - **no AI attribution** in commits and PRs, as `ship` requires;
  - **task-id completion** for `T-` in the prompt box.
- **tests**: `tests/mod/` (13 offline tests, `claude plugin test`), run in CI's new `mod` job.

### Changed
- **prompt router**: now the mod's `prompt.submit` hook; `scripts/prompt-router.sh` and its `UserPromptSubmit` entry are removed. It also skips prompts that are not the person's own. Ships alongside ck-code 7.13.1, whose mod uses the same rule for what a lite project is.

## [1.2.1] — 2026-10-12

### Changed
- **start**, **design**, **build**, **ship**: the wrong-plugin guard now redirects instead of blocking. In a full ck-code project the skill runs its ck-code counterpart for you (`build` → `/ck-code:build`, `ship` → `/ck-code:ship`, `start "<text>"` → `/ck-code:plan --quick`, `design <url>` → `/ck-code:design ds <url>`, an idea → `/ck-code:spec`), dropping lite-only arguments such as `T-NN`. A redirect happens once and never bounces back. The guard now treats `docs/architecture/` beside a `tasks/PLAN.md` as lite's own, so it can never disagree with ck-code's gate. It falls back to the ⛔ warning when ck-code is not installed.

## [1.2.0] — 2026-10-09

### Added
- **design** (new skill): design the UI with Claude Design before anything is built. With no argument or an idea, Claude describes the project back to you in one question round, then writes `docs/design-brief.md`. The brief is a complete prompt for claude.ai/design: real screens, real content, every empty, loading and error state, accessibility, and output conventions that make the result machine-readable. It is copied to the clipboard. `/ck-code-lite:design <url>` links the finished design system and caches every card and token under `docs/design-system/` (pull-only, same format as ck-code). Running it again refreshes the cache, which costs one call when nothing changed.
- **start**: a project with a UI is always offered "design first" once, inside the existing question round. Choosing it chains straight into the brief after the plan is written. A brief written before `start` becomes its requirement. The decision is recorded as a one-line `## Design` section in `docs/ARCHITECTURE.md`, and a decline is never asked again.
- **build**, **task-builder**: UI tasks build against the linked design. Each reads the screen's card first, then each component's card, and ports markup, class names and CSS exactly. The first UI task writes the token file, and parallel mode never fans out two UI tasks while the tokens are pending. A UI task reached while the design is still pending asks once: paste the URL to link it now, build without it, or stop. `--auto` builds without it and records a note.
- **qa-validator**: design fidelity. A literal color, size, radius, shadow or spacing value that a token covers fails QA.

## [1.1.2] — 2026-10-09

### Added
- **start**, **build**, **ship**: a wrong-plugin guard. A lite skill run in a full ck-code project (`tasks/VERSION.md` or `docs/architecture/` at the repo root) now prints a ⛔ warning naming the `/ck-code:` command to use, then stops before reading or writing anything. Before, a mistyped command could write a second plan beside the stories, or ship without moving the story's status.

## [1.1.1] — 2026-10-09

### Fixed
- **start**: a new project no longer gets the stack versions the model remembers (React 18 when 19 is current). Every `## Stack` version now comes from the package registry (one parallel lookup with a 15 s timeout), and the current coding idioms come from context7 (MCP, the `ctx7` CLI, then WebSearch). Each line records the date it was checked plus up to 4 best-practice bullets. A task that scaffolds the project or adds a dependency names those versions in its acceptance criteria. ADOPT keeps the installed versions and records a major-version gap as a decision without upgrading. EXTEND re-checks lines older than 90 days or marked `unverified`.
- **build**, **task-builder**: code follows the `## Stack` bullets, which act as the project's cache, so a build makes no lookups. The only exception is a dependency a task adds that `## Stack` does not list yet. A dependency is never installed at a version from memory. In parallel mode the builder returns the new `## Stack` line in its verdict and the orchestrator writes it.

## [1.1.0] — 2026-10-08

### Added
- **build**: `--auto` runs the waves unattended, with no question until the run ends. Each question takes its recommended answer: every task kept, `CONTINUE` at checkpoints, the narrowest reading of an ambiguous criterion (recorded as a note), and `KEEP` for anything left unmerged. QA and the integrity checks still gate every merge. The manual sign-off is deferred to a checklist in the final report, and each task gets a `manual test pending` note. With no test command the run refuses to start rather than record a test exception.

## [1.0.1] — 2026-10-05

A stabilization pass from three audits of 1.0.0 (scripts stress-tested on macOS and Linux, every skill cross-checked, a full run on a real project) and a review of the fixes. Plan format unchanged — no migration.

### Fixed
- **ck-lite**: a write that would corrupt the plan is refused before it lands, leaving the file byte-identical. Before, it was saved first and checked after: a `|` in a title, a body line shaped like a plan row, or a newline in a note could corrupt it.
- **ck-lite**: parallel writes no longer drop each other's updates (6–7 of 8 were lost). Every write now holds a lock, and a lock left by a dead process is taken over safely.
- **ck-lite**: `add` refuses self-dependencies, cycles, over-padded IDs (`T-005`), and `size: L` with a clear message, and leaves no temp files behind.
- **ck-lite `retire`**: it no longer deletes a worktree whose uncommitted work sits on a branch 0 commits ahead.
- **ck-lite `try-merge`**: it no longer wipes staged changes. It now dry-runs with `git merge-tree`, reports `DIRTY` when the branch changes a path that is uncommitted here, and treats a missing branch as a usage error.
- **ck-lite**: paths containing spaces stay whole; `commands` keeps labels such as `test:unit`; `show` exits 1 for an unknown ID; `waves` schedules a repeated ID once; writes keep the plan's file mode; CRLF plans are read correctly and written back as LF.
- **ck-lite**: it works from any subdirectory, using the nearest `tasks/PLAN.md` above it, so a monorepo project keeps its own plan.
- **ck-lite-qa**: a plan write or regenerated Python bytecode no longer voids the reuse stamp, which used to force a second full-suite run. Runs and logs are now kept per checkout, so two projects never share a `T-01`. Sub-second suites are no longer charged a 2 s poll.
- **build**: an interrupted (`doing`) task is resumed or offered with no argument, and its earlier branch or kept worktree is found. The next task branches from trunk instead of stacking on the previous task's branch, unless it `needs` that task.
- **build**: a recorded `test: (none)` exception can now pass QA, inline and in parallel. A `CORRUPT` task points at the lines to fix by hand. A missing `docs/ARCHITECTURE.md` points at `start`.
- **build, parallel mode**:
  - A run is no longer stopped by architecture docs that a fresh `start` left uncommitted.
  - `STOP HERE` reconciles before reporting.
  - A failing merged-result QA ends the run, and that QA run gets its own ID.
  - A merged worktree is retired on merge.
  - Held branches are noted on the task so a later build finds them.
  - An empty remaining scope ends the run cleanly.
  - Drift recovery `cd`s back to the main checkout.
- **ship**: it no longer marks a `doing` task done (that skipped QA and the manual test). It offers closing a task only when the task is still `todo`.
- **start**: a project with only one of `docs/ARCHITECTURE.md` and `tasks/PLAN.md` is handled without overwriting the doc. Python projects using `setup.py` or `requirements.txt` are detected. Multi-stack commands use `cd dir && …`. `node --test` gets a `test-one`.
- **qa-validator**: told up front that `ck-lite-qa` is the only command it runs; a bare run had skipped the reuse stamp.

### Added
- **ck-lite `drop`**: removes a mistaken `todo` or `blocked` task that nothing depends on.
- **tests**: 124 smoke assertions, up from 85. 33 of them fail on 1.0.0.

## [1.0.0] — 2026-10-05

A run's cost now tracks the work in front of it, not the age of the project, and the slow parts of a build are scripted or skipped — the four gates (clarify, RED, QA, manual test) are unchanged.

### Added
- **ck-lite** (`bin/`): the only reader and writer of `tasks/PLAN.md` — `open` (readiness worked out), `show`, `criteria`, `context`, `waves`, `set`, `files`, `note`, `done`, `next-id`, `init`, `add` (table rows generated), `check`, `stats` — plus the worktree steps with a safety rule (`base`, `worktrees`, `try-merge`, `retire`). An `Edit` needed a `Read` of the whole plan first; no skill reads or edits it now, so plan size costs nothing.
- **ck-lite-qa** (`bin/`): every test, build and lint run goes through it — one line per command, the output in a log, each pass stamped on the exact code state; long suites detach past the 600 s call limit.
- **task-builder** agent: builds one task of a parallel wave from a compact prompt plus the shared TDD rules, instead of re-loading the whole build skill (about 70% less loaded per agent).
- **Architecture areas**: past 150 lines `start` moves an area out of `docs/ARCHITECTURE.md` into `docs/areas/<area>.md`, listed under `## Areas`; `ck-lite context` gives a task the core plus only the area docs its files touch.
- **`test-one` command**: RED and GREEN run only the task's own tests; the full suite runs once, after cleanup.
- `tests/smoke.sh` and CI (Linux gawk + macOS bash 3.2).

### Changed
- **build**: the single-task skill is about 55% smaller — PARALLEL MODE moved to `references/parallel-mode.md`, loaded only for batches; RED/GREEN/cleanup live in `references/tdd-cycle.md`. The branch is picked and announced (a task branch off a protected one), never asked. Inline QA reuses the closing full-suite run when no code changed since; parallel QA never reuses. A fan-out wave's merged result gets one full QA run before the manual gate.
- **build PARALLEL MODE**: tolerates an uncommitted `tasks/PLAN.md` (resume after `STOP HERE` works); `test: (none)` and task drops are settled at P3; leftover unschedulable tasks are reported; worktrees from earlier runs are listed, never removed.
- **start**: writes tasks through `ck-lite init/add`; splits the architecture core in EXTEND mode.
- **ship**: closes the task before staging, so the status change lands in the commit.

### Removed
- `skills/build/references/parallel-dispatch.md` and DELEGATED MODE — replaced by `parallel-mode.md` and the `task-builder` agent.

### Migration
- No change to the `tasks/PLAN.md` format; existing plans work as they are. `docs/areas/` is optional. Moving up to ck-code needs ck-code ≥ 7.6.1, whose migrator turns areas into epics and feature docs.

## [0.5.0] — 2026-10-05

### Added
- **build**: a worktree kept past a parallel run (`KEEP` on a held, conflicted or blocked task) now sheds its rebuildable build output through the new `ck-lite-reclaim` (`bin/`), which deletes only build-output directories (`target/`, `node_modules/`, `dist/`, `.venv/`, …) that git ignores and that hold no tracked file, keeps source, commits and gitignored config such as `.env`, refuses the main checkout, and prints one `freed` line — a Rust/Tauri `target/` alone runs to 5–20 GB per worktree. Merged worktrees were already removed as they land. No format change to `tasks/PLAN.md` or `docs/ARCHITECTURE.md`.

## [0.4.1] — 2026-09-29

### Changed
- **build**: code comments now follow a brevity rule — only a *why*, an invariant, a workaround or a one-line doc comment, in the fewest words that stay precise (no filler, no restated names or types, no history) — enforced by a new 4.3 cleanup check 6, so generated code costs fewer tokens on every later read.

## [0.4.0] — 2026-09-21

### Added
- **prompt-router** (`scripts/prompt-router.sh`, `UserPromptSubmit`): every free-text prompt in an adopted project (`tasks/PLAN.md` or `docs/ARCHITECTURE.md`) now receives `references/prompt-routing.md` as context — a three-line intent → skill table — so "implement T-03" runs `build`, a bug or feature with no task runs `start` (EXTEND mode) then `build`, and "ship it" runs `ship`, without the user typing the slash command. The chosen skill is announced in one line and invoked; the prompt is the consent. Silent on a slash command, on a reply under 12 characters (an answer to a running skill), in a repo that never adopted the workflow, and in a full ck-code project, whose own router owns the prompt. Bash 3.2, no jq, always exits 0. No format change to `tasks/PLAN.md` or `docs/ARCHITECTURE.md`.

## [0.3.1] — 2026-09-17

### Changed
- **start**: Phase 5 now orders tasks demo-first. The first task makes the app run with its user-facing surface reading fixture data behind one adapter module; every remaining surface task follows; backend tasks come last, one per fixture, each `needs` the surface task it serves and is verified by re-running that surface with real data. A fixture with no replacing task in the plan, or an acceptance criterion that needs Postman or curl to check, is a planning defect. Headless projects (library, daemon, pure API) say so and order core code first. No format change to `tasks/PLAN.md`.

## [0.3.0] — 2026-09-09

### Added
- **references/rtk.md** (new): RTK is an optional third-party `PreToolUse` hook that filters command output before it reaches context. Documents the command forms its hook recognizes and the rule that a skill must never hardcode an `rtk` prefix. Linked from `start` and `build`.

### Changed
- **references/stack-commands.md**: the Node row and the `## Commands` example now resolve to the `<runner> run <script>` long form (`npm run test`, `pnpm run test`, `pnpm run build`). `npm test` is an exact alias of `npm run test`, but only the long form is filtered by RTK — and `build` runs that one command on every RED and GREEN cycle, again in QA, and again per worktree in `--waves`.
- **start/references/architecture-template.md**: the `## Commands` example matches the new long form.

## [0.2.7] — 2026-08-31

### Changed
- **build**: Phase 4.3 Cleanup is now five explicit checks over the task's diff — code the repo already has (a grep, not a recollection), duplication inside the diff, dead code, single-caller wrappers, and surface no acceptance criterion asked for. It stays one bounded pass, and leaves deliberate boundaries and repeated test setup alone.

## [0.2.6] — 2026-08-31

### Added
- **build / ship / start**: `allowed-tools` frontmatter pre-approving the git and `gh` commands each skill actually runs, so a normal run no longer stops on permission prompts.
- **qa-validator**: `effort: low` and `experimental.cacheTtl: "1h"` — the agent is re-dispatched once per task in a wave, so a 1-hour prompt cache avoids re-caching its system prompt on every call.

## [0.2.5] — 2026-08-12

### Fixed
- **start / ship**: never create or enter a git worktree — both work in the checkout they were invoked from, so the artifacts they write and the diff they ship are not stranded on an isolated branch.
- **build**: a single task never gets a worktree — Phases 2–7 run inline on a branch created in place with `git checkout -b`. Isolation is cut only by the PARALLEL MODE orchestrator, and only for a wave of two or more concurrent tasks.
- **build**: the orchestrator dispatches isolation without entering it — P1 records the main checkout path alongside the target branch, and P7 verifies both at its start and end, stopping the run on drift instead of merging from the wrong side.
- **build**: P8 now reconciles every surviving worktree against `git branch --merged` and asks the user to merge, keep or discard each one before the report; a run can no longer end with unmerged work nobody chose to keep.

### Added
- **references/worktree-policy.md**: plugin-wide contract naming which situations may cut a worktree, forbidding manual isolation, and defining return-to-base and the no-orphan rule.

## [0.2.4] — 2026-08-11

### Changed
- **build**: PARALLEL MODE isolation now follows wave width. A wave holding exactly one
  task is dispatched **solo** — one agent in the main checkout on `$TARGET`, no worktree,
  no branch to merge — held in place by an explicit branch guard and verified against a
  baseline SHA instead of a peer branch. Worktrees are cut only for waves of two or more,
  where a peer actually exists to isolate from; a one-task wave no longer pays a cold
  dependency install. No task is ever built inline once PARALLEL MODE is entered.
- **build**: a `--waves` run is now bounded by an explicit context budget — wave width
  capped at 4, acceptance criteria read one wave at a time instead of for the whole scope,
  each finished task collapsed to a one-line ledger row, and a checkpoint every three waves
  offering to stop. Stopping is free: status lives in `tasks/PLAN.md`, so `--waves` resumes
  from it in a fresh context.

## [0.2.3] — 2026-07-29

### Changed
- **start / build / ship**: dropped the default-valued `disable-model-invocation: false` frontmatter line.

## [0.2.2] — 2026-07-29

### Changed
- **start, build, ship**: every `tasks/PLAN.md` read is scoped to open work, so a run's
  cost tracks remaining tasks instead of project age. Rows are filtered to
  `todo`/`doing`/`blocked` — the status vocabulary is closed, so an ID absent from that set
  is `done` and dependencies resolve without loading a finished row — and a single `awk`
  extractor replaces the grep-offsets-then-`Read` pair for section lookup. On a 101-task
  plan a build run reads 27 lines instead of 228, and a parallel batch 44 instead of 504.
- **start**: reports once when a plan passes 40 open tasks or `docs/ARCHITECTURE.md`
  passes 150 lines, pointing at `/ck-code:migrate`. A notice, never a block.
- **start**: `## Decisions` is kept to live choices — a reversal folds into the line it
  replaces and anything the toolchain now enforces is deleted, so the one section that grew
  with project history stays proportional to current architecture.

### Fixed
- **build, ship**: the three-line consistency check is anchored per line. The previous
  unanchored `grep -n "T-NN"` also matched every task listing `T-NN` in its `needs`, so it
  returned the promised three hits only for a task nothing depended on, and could not
  distinguish `T-01` from `T-010`.

## [0.2.1] — 2026-07-27

### Fixed
- **build**: parallel runs no longer leave stale worktrees behind — a merged and
  signed-off task's worktree is removed and its branch deleted in P7 beside the status
  flip, P1 sweeps worktrees left by earlier runs, and P8 accounts for every worktree still
  standing in the batch report. `git worktree prune` alone never removed them, so each
  merged task used to leak one.

## [0.2.0] — 2026-07-27

### Added
- **build**: parallel and wave execution — `/ck-code-lite:build T-02 T-05` builds
  independent tasks concurrently, one git worktree each, and `--waves` drives the whole
  remaining plan in dependency-ordered waves. Waves come from the plan's `needs` column,
  tasks declaring the same file never run together, and the orchestrator remains the sole
  writer of `tasks/PLAN.md` so concurrent branches cannot conflict on the plan table.
  RED, QA and manual sign-off all still gate a task before it is marked `done`.

## [0.1.1] — 2026-07-27

### Changed
- **start / README**: outgrowing lite now names the way out — `/ck-code:migrate` converts a
  lite project's `tasks/PLAN.md` and `docs/ARCHITECTURE.md` to the full ck-code v4 layout,
  so the two-file workflow is no longer a dead end.

## [0.1.0] — 2026-07-27

### Added

- **start**: writes `docs/ARCHITECTURE.md` and a flat `tasks/PLAN.md` from a description,
  a spec file, or an existing codebase; re-runs append tasks without clobbering.
- **build**: implements one task end to end — a confirmed-failing test before any code,
  an isolated QA pass, and a manual sign-off before the task is marked done.
- **ship**: conventional commit plus pull-request create-or-update, with plain-language
  copy for non-engineers and no AI references in any artefact.
- **qa-validator** agent: runs the project's own commands in an isolated context and
  returns a per-criterion verdict plus one summary line, never the full suite output.
- Shared references for the plan-file format and manifest-to-command resolution.
