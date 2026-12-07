# Plugin redirect — a lite skill in a full ck-code project

Read by `start`, `design`, `build`, `ship` and `release` (the five skills with a Phase 0 plugin guard)
when it finds a full ck-code project. ck-code's state (stories, epics, the layout stamp) is something
ck-code-lite cannot read or keep in step, so the skill hands the request to its ck-code counterpart
instead of running.

## When it applies

The guard injects `ls -d` over `_ck-code/tasks/VERSION.md`, `tasks/VERSION.md`, `_ck-code/docs/architecture`,
`_ck-code-lite/tasks/PLAN.md`, `tasks/PLAN.md` and `.ck-oneshot/PLAN.md` (`design` also lists
`_ck-code-lite/docs/design-system`). The project is ck-code's when the output lists a `VERSION.md`
(ck-code's layout stamp, current or pre-folder), or lists `_ck-code/docs/architecture` (its feature
docs) **without** any `PLAN.md`. A plain `docs/architecture` (ADRs, arc42) is no marker: it is any
repository's. Anything else is lite's own — continue. A lite plan beside an unstamped
`_ck-code/docs/architecture/` stays lite's: ck-code reads that same project as lite
(`_ck-code-lite/tasks/PLAN.md` with no stamp) and redirects here, so the two guards are disjoint and
can never bounce a request between them. Both plugins' mods use this same rule (`isLiteLayout`, in
`hooks/mod/logic.ts`), so the mods and the guards agree.

## Redirect

Before any read, write or command, print one line, then call
`Skill({ skill: "ck-code:<skill>", args: "<args>" })` with no question — the user's command
is the consent — and end the lite skill once it returns:

```
↪ ck-code project — running /ck-code:<skill> <args>
```

An argument with no ck-code meaning (a `T-NN`, `--waves`) is dropped, and the `↪` line says so:
`(T-NN ids are lite only — dropped)`. `--auto` has one — ck-code's `build` runs unattended
too — and is carried over to `ck-code:build`.

| Lite skill | Request | Runs |
|---|---|---|
| `build` | no argument, or `--auto` when the request carried it (a `T-NN`, `--waves`, `--quick`, `--full` is lite only, dropped; ck-code takes `--quick` with a story path alone) | `ck-code:build` |
| `ship` | no argument (a `T-NN` is dropped) | `ck-code:ship` |
| `release` | any, same argument | `ck-code:release` |
| `start` | `--tests`, with `--dry-run` when given | `ck-code:migrate --tests` (same flags) |
| `start` | free text | `ck-code:plan --quick "<text>"` |
| `start` | a spec path | `ck-code:plan <path>` |
| `start` | empty | `ck-code:guide` (it names the next step) |
| `design` | `replicate <source>` | `ck-code:design replicate <source>` |
| `design` | a uuid, claude.ai/design, claude.ai artifact or figma.com URL | `ck-code:design ds <url>` |
| `design` | `preview` | `ck-code:design ds preview` |
| `design` | `figma [idea]` | `ck-code:spec <idea>` (it offers Figma) |
| `design` | `link`, or empty with `_ck-code-lite/docs/design-system` listed | `ck-code:design ds` |
| `design` | anything else | `ck-code:spec <text or path>` (it writes the Claude Design brief) |

## BLOCK — when there is nothing to redirect to

Print, then stop with no hand-off, when the `Skill` call fails (ck-code is not installed), or
when this lite skill was itself started by a ck-code redirect (the previous step of this turn
was a `↪ … running /ck-code-lite:…` line):

```
⛔ This is a ck-code project, not a ck-code-lite one.
   /ck-code-lite:<skill> would write lite state beside ck-code's stories.
   Use /ck-code:<skill> <args> instead.
```

When the `Skill` call failed, add `Install it: /plugin install ck-code@ck-marketplace`.

## Rules

- **Never redirect twice** — a skill reached by a redirect from ck-code BLOCKs instead of
  redirecting back.
- **Never read or write project state before the redirect** — it runs first, in Phase 0.
- **Never ask before redirecting** — the user typed the command; asking turns a typo into
  a round trip.
