# The TDD cycle — RED, GREEN, cleanup

Read by `build` (Phases 3–4, inline) and by the `ck-code-lite:task-builder` agent (one task in
a parallel wave). Same rules in both places; only the caller's bookkeeping differs, and the
caller says how.

## Running tests

Every test, build and lint command runs through `ck-lite-qa`, never bare:

```bash
ck-lite-qa run T-05 one="pnpm run test -- test/count.test.js"
ck-lite-qa run T-05 test="pnpm run test"
```

Labels are letters, digits and `_` only — `one` for a `test-one` run, `test` for the full
suite; a hyphenated label is refused. It prints one line per command, plus the last 40 lines of a failure; the full log stays at the
printed path for a `Read` when 40 lines are not enough. Exit 3 prints `RUNNING`: the suite is still going, so continue it with the
`cd <dir> && ck-lite-qa wait T-05` line it prints (runs are per checkout) and never start it a
second time. Give every `ck-lite-qa` call a 600000 ms Bash timeout. **`ck-lite-qa wait` is the
only way to wait**, in the foreground — it returns on its own within 170 s, under the 180 s
after which a sub-agent's Bash call is moved to the background. Never write a
wait loop (`until`/`while … sleep`, a `pgrep`, polling a task's output file): it outlives you,
and some never end. A call the harness moved to the background is never polled either — run
`ck-lite-qa wait T-05` in the foreground, which attaches to the same run.

A queued run says so in its `RUNNING` line: the wait is expected, so continue with `wait`. A command
that runs past `CK_QA_TIMEOUT` (default 3600 s) is stopped and reports `FAIL — timed out`: diagnose the
hang, never raise the deadline and re-run.

**Inner loop = the task's own tests.** When `## Commands` has a `test-one` line, RED and GREEN
run only the task's test files through it (`{files}` → the paths, space-separated). The [own
check](#own-check) ends the cycle. Every other test the task can reach runs **once, in the
background**, after the cycle ([qa-lane.md](qa-lane.md)): a break elsewhere comes back from there.
With no `test-one`, every run is the full `test`.

**C/C++ lines, once per project, before RED.** A `test` line running `ctest` with neither `-j`
nor `--parallel` and no serial note gets the one parallel check of
[stack-commands.md § 5](stack-commands.md#5-ctest-runs-its-tests-in-parallel). A Catch2 v3
suite (`catch_discover_tests` in a `CMakeLists.txt`) with no `test-one` gets one: the § 4
Catch2 row, written into `## Commands` with `Edit`. Each is checked once — a line already
there is never questioned again.

Never run `build`, or `lint` over the whole project, in the cycle — the background run does both. Never pipe a test command
into `tail`, `grep` or `head`: the log already holds everything, and a second run to see a
different slice of the same output is the most expensive habit this cycle can have.

### End-to-end specs

An e2e suite is minutes long and never the inner loop. When `## Commands` has a `test-e2e`
line (or `test-e2e-*` or `test-integration` lines — an integration suite follows every rule
here), a task runs **only its own specs**, by path, through `ck-lite-qa`
(`--covers 'e2e/export.spec.ts' e2e="$(ck-lite-heavy command e2e only e2e/export.spec.ts)"`, so
`ship` never runs a spec again on the code it passed on): the files it wrote or edited, one
at a time, each marked `// ck-heavy: T-05`. Every other spec waits for `ship`, which asks once
before the push. A task that writes no spec runs no e2e at all. Rules:
[heavy-tests.md § In a task](heavy-tests.md#in-a-task).

## RED — the failing test comes first

**No implementation file is created or edited until a test run has been observed failing** —
for every task with a logic criterion. Absolute. The carve-outs: a task whose every criterion is
[checked by review](#which-criteria-get-a-test) writes no test and goes straight to GREEN, and
`build`'s inline QUICK route changes a cosmetic value no test asserts.

### Which criteria get a test

Decide per `### Acceptance` checkbox, before RED. A test exists where a wrong edit could break
behaviour **without** a compile, type or lint error; everywhere else the own check, the reviewer
and the manual test already catch the break, and a test only adds runtime.

| **Logic: test-first** | **Checked by review: no unit test** |
|---|---|
| business rules, pricing, totals, quotas, dates | static pages, layout, copy, labels, styles |
| validation and parsing of input, formats, limits | config, wiring, routes, DI, the app entry, re-exports |
| permissions, auth decisions, state transitions | CRUD that only passes a contract's fields through |
| a non-trivial algorithm (sort, schedule, match, merge) | types, seed data, constants, a framework doing what it documents |
| error handling the criterion names, a data migration | a component that only renders the props it is given |
| every bug fix and manual-test finding: its regression test, always | |

- **Unsure → logic.** A criterion that mixes both gets a test for its logic part only.
- **Checked by review** still needs proof: the reviewer cites the `file:line` that meets it, the
  own check is green, and the manual test exercises it. It is never `NOT-COVERED`.
- A test that already asserts a value the task changes is still updated first, whatever the column.
- **End-to-end specs** exist only for a critical journey — the path of a `must` requirement a
  user would notice broken first — 3–5 for the whole plan, never one per task. They are heavy
  ([heavy-tests.md](heavy-tests.md)).

The RED line names the review-checked ones: `RED: 4 tests, 4 failing — AC3 checked by review (copy) — <first failure>`.

**No test runner.** `test: (none)` stops the cycle. The caller presents the choice (name a
test command, or record a documented exception) — never pick the exception, and never proceed
as though RED happened. Under a recorded exception, RED and the own check's `own` are skipped and
cleanup still applies; QA is told so with `exception: <reason>`.

**Write the tests.** At least one per logic criterion, following the nearest existing
test file — same framework, naming and layout. A test goes in the test file that mirrors the
file under test (`cart.ts` → `cart.test.ts`, `Clip.cpp` → `ClipTests.cpp`), created when
missing: never append to a catch-all file (`App.test.tsx`, `misc.test.ts`), and never mount
the root `App` to test one component unless the criterion is about the app shell.
`ck-lite-affected`, which scopes the background run, picks a test file by what it imports, so a
file importing the whole app runs on every task. Per file: the main path, plus the edge or error
a criterion names or the code branches on — typically 3–8 cases, one parameterised test when
several inputs drive the same behaviour. Never an edge case the code has no branch for, a test
of a constant, config or static copy, or a test of what the framework documents. Assert observable behaviour, never
implementation detail: a test that mirrors the code line for line passes a wrong one. An e2e
test never opens a window in front of the user: follow [background-tests.md](background-tests.md)
for its launch. Every temp file, directory, settings file, port or database a test creates gets
a per-run unique name (`mkdtemp`, the framework's tmp fixture, a random port) — the same suite
runs at once in sibling worktrees, and a fixed name makes them collide at random. A test removes what it creates in its teardown, also
when it fails. A service container you start by hand for the tests carries the label that lets
`ck-lite-qa tidy` remove it: `docker run --label ck.test="$(git rev-parse --show-toplevel)" …`.

**Confirm they fail**, then report one line:

```
RED: 5 tests written, 5 failing — <first failure, one line>
```

A test that passes before any implementation exists is testing nothing. Fix it first.

## GREEN — minimum code

Write the **minimum** code that makes the failing tests pass. Reuse before adding: check for an
existing helper, type or utility first. Write it the way the `## Stack` idiom bullets say —
they are the current practice for the installed versions, and override what memory suggests.
A dependency `## Stack` does not list is researched first, per
[stack-research.md](stack-research.md) (registry version, one context7 lookup), and installed
without a remembered version; the caller says where its `## Stack` line goes. Re-run after each significant change; stop as soon as
everything passes — never build ahead of the criteria.

**Malagasy text is never shipped from memory.** Once the task's Malagasy strings (labels,
messages, locale files) are written, run the `ck-tools:malagasy` skill on their files
(`check <files>`, through the `Skill` tool) before the own check, and report its doubtful words.
Text the user fixed word for word stays, with the doubt named. ck-tools not installed → say
`Malagasy text not checked: install ck-tools` in the report, with the files.

Comments only where the code cannot speak for itself: a *why*, an invariant, a workaround with
its issue link, or a one-line doc comment on an exported symbol. Fewest words that stay
precise — fragments are fine (`// UTC; caller converts`); no filler (`This function…`), no
restating a name, param or type, no history (`// added for T-03`), no commented-out code.

**Track what was touched.** Every file edited that is not already in the task's `files:` is
recorded — inline with `ck-lite files T-05 <path>…`; a task-builder agent lists it in its
verdict instead, because it never writes the plan.

## Cleanup — one bounded pass

With tests green, one pass over the diff — the files this task touched, never wider:

1. **Already exists** — before keeping a new helper, type or utility, grep the repo for its
   verb + noun and for a distinctive line of its body. A hit means call or extend the existing
   one. GREEN said to reuse; this verifies it.
2. **Duplication** — the same block twice in the diff. Two copies differing by a value are a
   parameter; three are a helper.
3. **Dead code** — an export nothing imports, a parameter no body reads, an import no line uses,
   a branch no test reaches.
4. **Single-caller wrapper** — a wrapper with one caller and no behaviour of its own. Inline it.
5. **Beyond the criteria** — an option, flag or config key no criterion asked for. Delete it.
6. **Comments** — delete any the code already says; trim any longer than GREEN allows. A
   test's descriptive comment or a mandated file header is not a finding.
7. **Tests this task added** — two that drive the same path to the same outcome (keep one, or
   merge into a parameterised test), one of a criterion checked by review, one that asserts mock
   calls or internals instead of output. Delete it. Never the only test of a logic criterion, a
   regression test, or a test the task did not add.

Also fix misleading names, and extract a function where one obviously wants to exist. Make
every cleanup edit, then run the task's tests **once** — never once per edit. Red → revert the
last edits one at a time until green. Leave alone what the codebase makes
deliberate: a boundary the architecture docs draw, or test setup repeated for readability.
Anything larger than a few minutes is its own task, not cleanup.

## Own check

Last step, after cleanup, with nothing left to edit — the cheap failures, never the suite:

```bash
ck-lite-qa run T-05 --reuse --covers 'test/count.test.js' own="pnpm run test -- test/count.test.js" lint="npx eslint src/count.js"
```

`--reuse`: `own` written exactly as cleanup's run reports `REUSED` when no edit followed it — a
test never runs twice on the same code. `--covers`: on PASS the task's test files are recorded
green on this code, and the background run skips them (`--skip-green`).

`own` is `test-one` on the task's own test files. `lint` is the linter on the changed files; drop
it when the linter takes no paths. Add `types` when `## Commands` or the project has a separate
typecheck. Fix what is red and run it again. Never widen it to look for a regression elsewhere:
that is the background run's, which starts as soon as the cycle is over.
