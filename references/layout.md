# Project layout — `_ck-code-lite/`

Read by `start`, `design`, `build` and `ship` when their Phase 0 finds a project still outside the
folder. Everything ck-code-lite writes into a project lives under one visible folder, so its
files never mix with the project's own `docs/` or `tasks/`:

| Path                                   | Holds                                        |
|----------------------------------------|----------------------------------------------|
| `_ck-code-lite/tasks/PLAN.md`          | the plan ([plan-format.md](plan-format.md))  |
| `_ck-code-lite/docs/ARCHITECTURE.md`   | the core architecture doc                    |
| `_ck-code-lite/docs/areas/<area>.md`   | area docs                                    |
| `_ck-code-lite/docs/design-system/`    | the Claude Design or Figma cache             |
| `_ck-code-lite/docs/design-brief.md`   | a design brief not yet linked                |
| `_ck-code-lite/docs/replica/<slug>/`   | `design replicate` output                    |

Left at the repository root, because tools read them there: `docs/RELEASE.md` (the release
recipe), `.ck-heavy-tests`, `.ck-test-areas`, `.ck-qa-lane`. The prefix is an underscore, not
a dot: ripgrep, Grep and Glob skip dot-folders, and a builder searching the repo must find these docs.

## Projects outside the folder

- **Older lite layout** — `tasks/PLAN.md`, `docs/ARCHITECTURE.md`, `docs/areas/`,
  `docs/design-system/`, `docs/replica/`, `docs/design-brief.md` (ck-code-lite before 1.28.0).
  The `docs/` files move only beside an old `tasks/PLAN.md`, or when the architecture doc is
  recognisably lite's (Commands, Folder structure and Areas sections); a hand-written
  `docs/ARCHITECTURE.md` of a plain repository stays where it is.
- **A one-shot run** — `.ck-oneshot/PLAN.md` from `/ck-oneshot:shot` that never reached its
  hand-over (a run that stopped). A finished shot hands over into `_ck-code-lite/` itself.
  An issue run (`.ck-oneshot/mode` reads `issues`) is never taken over.

`ck-lite` refuses to read a plan at the old path; nothing works in place.

## Move

Before any other read or write:

1. `ck-lite migrate --check` — one `MOVE src → dst` line per path, then `PENDING`.
   `CONFLICT`, `ONESHOT` or `CKCODE` → print its lines and stop: a target already exists (the
   user merges the two by hand), the one-shot run is not ready, or it is a ck-code project.
2. Ask once (`AskUserQuestion`): *Move ck-code-lite's files into `_ck-code-lite/`?* — the
   `MOVE` lines, then options **Move and commit (Recommended)** · **Not now**. For a one-shot
   run, add that the run's own state (digests, logs) is removed and it can no longer resume.
   Under `--auto`, an older lite layout moves without the question; a one-shot run still asks.
3. **Move** → `ck-lite migrate --commit` (tracked paths move with `git mv`, history follows;
   one commit holding only the moved paths). Print its last line; when
   `.claude/ck-code-lite-required.sh` exists, refresh it with `ck-lite-bootstrap install --quiet`.
   Continue the skill.
   **Not now** → print `⛔ ck-code-lite reads only _ck-code-lite/ — run the command again to move.`
   and stop.

## Rules

- **Never read, edit or recreate a file at its old path** — move it, or stop.
- **Never take over a one-shot run unasked** — it ends that run for good.
- **Never resolve a `CONFLICT` yourself** — two copies of a plan are the user's to merge.
