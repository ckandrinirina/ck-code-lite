#!/usr/bin/env bash
# Sub-sessions: land what a desktop-app session started from this one built, and prove that
# nothing is lost before it is archived. Byte-identical in ck-code (scripts/ck-sub.sh),
# ck-code-lite (bin/ck-lite-sub) and ck-oneshot (bin/ck-shot-sub); the plugin doctor gates it.
#
# Usage:
#   <sub> land <worktree|branch>      merge it into the branch checked out here
#   <sub> check <worktree> [<branch>] SAFE, or KEEP with the reason
#   <sub> guide                       the steps: land, test, archive, report
#   <sub> hook                        PostToolUse hook of the app's start_session tool
#
# land   --no-ff; refuses on the trunk (except a running one-shot, which commits there), with
#        tracked changes here or anything uncommitted there; a conflict is aborted, so this
#        checkout is left as it was. <worktree> is an absolute path.
# check  reads what the worktree holds, not only the branch the app lists: its HEAD, every
#        branch it committed on, uncommitted and untracked files, a half-done merge
#        or rebase, submodule commits on no remote. Work counts as landed when this branch or
#        the remote trunk contains it, or when merging it would change nothing (a squash).
#
# Exit 0 = landed / SAFE, 1 = KEEP, 2 = usage error. Deletes nothing.

set -uo pipefail

SELF="$(basename -- "$0" .sh)"
ROOT="$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd -P)"
die()  { echo "$SELF: ERROR — $*" >&2; exit 2; }
keep() { echo "KEEP — $*"; exit 1; }

trunk() {  # the remote's default branch, else the first usual name that exists
  local t
  t="$(git symbolic-ref --quiet --short refs/remotes/origin/HEAD 2>/dev/null)" && { echo "${t#origin/}"; return; }
  for t in main master develop; do
    git show-ref --verify --quiet "refs/heads/$t" && { echo "$t"; return; }
  done
}

contains() {  # target rev → 0 when target already holds everything rev brings
  local tree
  git merge-base --is-ancestor "$2" "$1" 2>/dev/null && return 0
  # git < 2.38 has no --write-tree: the answer is then "not landed", the safe side
  tree="$(git merge-tree --write-tree "$1" "$2" 2>/dev/null)" || return 1
  [ "$tree" = "$(git rev-parse "$1^{tree}")" ]
}

landed() {  # rev → 0 when it is in HEAD or in the remote trunk
  local t
  contains HEAD "$1" && return 0
  t="$(trunk)"
  [ -n "$t" ] && git show-ref --verify --quiet "refs/remotes/origin/$t" || return 1
  contains "refs/remotes/origin/$t" "$1" && return 0
  git fetch --quiet origin "$t" 2>/dev/null || return 1
  contains "refs/remotes/origin/$t" "$1"
}

unsaved() {  # worktree → prints why it holds work no commit has; nothing when it holds none
  local st g f subs
  st="$(git -C "$1" --no-optional-locks status --porcelain 2>/dev/null)" || { echo "git status failed in $1"; return; }
  [ -z "$st" ] || { echo "uncommitted files in $1: $(printf '%s\n' "$st" | head -n 3 | cut -c4- | tr '\n' ' ')"; return; }
  g="$(git -C "$1" rev-parse --absolute-git-dir)"
  for f in MERGE_HEAD CHERRY_PICK_HEAD REVERT_HEAD rebase-merge rebase-apply; do
    [ ! -e "$g/$f" ] || { echo "a merge or rebase is half done in $1"; return; }
  done
  # a worktree's submodule clones are deleted with it
  subs="$(git -C "$1" submodule foreach --quiet --recursive \
    '[ -n "$(git branch -r --contains HEAD 2>/dev/null)" ] || echo "$sm_path"' 2>/dev/null)"
  [ -z "$subs" ] || echo "submodule commits on no remote: $(printf '%s' "$subs" | tr '\n' ' ')"
}

# an absolute path only: a branch may share its name with a folder of the project
is_dir() { case "$1" in /*) [ -d "$1" ] ;; *) return 1 ;; esac; }

built_on() {  # worktree → "<name> <last commit>" for each branch, or detached commit, it committed on
  git -C "$1" reflog show --format='%H %gs' HEAD 2>/dev/null | awk '
    { l[NR] = $0 }
    END {
      on = ""
      for (i = NR; i > 0; i--) {
        sha = substr(l[i], 1, index(l[i], " ") - 1); msg = substr(l[i], length(sha) + 2)
        if (msg ~ /^checkout: moving from /) {
          n = split(msg, w, " ")
          # commits seen before the first checkout were made on the branch it left
          if ("" in last) { last[w[4]] = last[""]; delete last[""] }
          on = w[n]
        }
        else if (msg ~ /^(commit|merge|cherry-pick|revert)/) last[on] = sha
      }
      for (b in last) print (b == "" ? "-" : b), last[b]
    }'
}

here() { [ "$(git -C "$1" rev-parse --show-toplevel 2>/dev/null)" = "$(git rev-parse --show-toplevel)" ]; }
same_repo() {
  [ "$(git -C "$1" rev-parse --path-format=absolute --git-common-dir 2>/dev/null)" = "$(git rev-parse --path-format=absolute --git-common-dir)" ]
}

land() {
  local rev="$1" cur t why title n files
  cur="$(git symbolic-ref --quiet --short HEAD)" || keep "this checkout is on no branch"
  if is_dir "$1"; then
    same_repo "$1" || keep "$1 belongs to another repository"
    if here "$1"; then echo "LANDED — it worked in this checkout"; return 0; fi
    rev="$(git -C "$1" rev-parse HEAD)"
  else
    git show-ref --verify --quiet "refs/heads/$1" || keep "no worktree or local branch named $1"
    set -- "$(git worktree list --porcelain | awk -v b="branch refs/heads/$1" '/^worktree /{ w = substr($0, 10) } $0 == b { print w }')"
  fi
  if [ -n "$1" ]; then why="$(unsaved "$1")"; [ -z "$why" ] || keep "$why"; fi
  if landed "$rev"; then echo "LANDED — nothing new for $cur"; return 0; fi
  t="$(trunk)"
  if [ ! -d "$(git rev-parse --show-toplevel)/.ck-oneshot" ]; then
    case "$cur" in main|master|develop|"$t") keep "this checkout is on the trunk ($cur): land it through its own pull request" ;; esac
  fi
  [ ! -e "$(git rev-parse --absolute-git-dir)/MERGE_HEAD" ] || keep "a merge is in progress in this checkout: finish it first"
  [ -z "$(git status --porcelain -uno)" ] || keep "tracked changes in this checkout: commit them first"
  n="$(git rev-list --count --no-merges "HEAD..$rev")"
  # never the branch name: the app's own prefix would end up in the project's history
  title="$(git log -1 --no-merges --format=%s "$rev")"
  if ! why="$(git merge --no-ff "$rev" -m "Merge sub-task: $title" 2>&1)"; then
    files="$(git diff --name-only --diff-filter=U | tr '\n' ' ')"
    git merge --abort >/dev/null 2>&1
    [ -z "$files" ] || keep "conflict in $files(merge aborted, this checkout is unchanged)"
    keep "merge failed, this checkout is unchanged: $(printf '%s' "$why" | tail -n 2 | tr '\n' ' ')"
  fi
  echo "LANDED — $n commit(s) merged into $cur at $(git rev-parse --short HEAD)"
}

check() {
  local wt="$1" listed="${2:-}" b sha why
  if is_dir "$wt"; then
    same_repo "$wt" || keep "$wt belongs to another repository"
    if here "$wt"; then echo "SAFE — it worked in this checkout, its changes are here"; return 0; fi
    why="$(unsaved "$wt")"; [ -z "$why" ] || keep "$why"
    landed "$(git -C "$wt" rev-parse HEAD)" || keep "$(git -C "$wt" rev-parse --abbrev-ref HEAD) has commits that are not landed ($wt)"
    while read -r b sha; do
      [ -n "$b" ] || continue
      ! git show-ref --verify --quiet "refs/heads/$b" || sha="refs/heads/$b"
      landed "$sha" || keep "$b has commits that are not landed"
    done <<EOT
$(built_on "$wt")
EOT
  elif [ -z "$listed" ]; then keep "$wt is gone and no branch was given: nothing to check"
  elif ! git show-ref --verify --quiet "refs/heads/$listed"; then keep "neither $wt nor branch $listed exists: cannot prove its work landed"
  fi
  if [ -n "$listed" ] && git show-ref --verify --quiet "refs/heads/$listed"; then
    landed "refs/heads/$listed" || keep "branch $listed has commits that are not landed"
  fi
  echo "SAFE — everything it built is landed"
}

guide() {
  cat <<EOT
Sub-sessions: bring their work back here, then archive them. Do this when this session's own
work is finished and before its pull request opens; again when a sub-session ends later.
No ccd_session_mgmt tools (a terminal): there is nothing to do.

1. mcp__ccd_session_mgmt__list_sessions {"linked": true, "limit": 100} and get_session "self".
   Yours: the rows whose startedBy chain leads to this session. Never touch the session that
   started this one, its other sessions, a sideChat, or a pinned row.
2. Deepest first, for each one:
   - state working or needs_input, or prState OPEN → leave it, say why.
   - its report says the work is unfinished or failing → leave it, say why.
   - $SELF land <cwd>, or <branch> when that folder is gone. Uncommitted files → ask that
     session (SendMessage) to commit them, and land when it reports. A conflict → leave it and
     name the files; the user decides. Never land while builders of a wave are running.
3. Something landed → run the project's tests for it the way this skill runs its own. Red → fix
   it here first; archive nothing yet.
4. $SELF check <cwd> <branch>, right before archiving. SAFE →
   mcp__ccd_session_mgmt__archive_session with its sessionId and "work merged into <branch>".
   KEEP → leave it. A branch KEEP names that is this sub-session's own work: land it, check again.
   A refused or denied archive is final: never try another way, list it for the user.
5. Report one line per sub-session: landed and archived, or kept and why. Delete no session,
   branch or worktree by hand: archiving cleans up the worktree.
EOT
}

hook() {  # fixed wording only: nothing from the event reaches the model
  local raw dir name mark
  raw="$(cat)"
  case "$raw" in *start_session*) ;; *) return 0 ;; esac
  grep -Eq '"target" *: *"cloud"' <<<"$raw" && return 0
  dir="$(git -C "${CLAUDE_PROJECT_DIR:-.}" rev-parse --show-toplevel 2>/dev/null)" || return 0
  name="$(sed -n 's/.*"name" *: *"\([a-z-]*\)".*/\1/p' "$ROOT/.claude-plugin/plugin.json" 2>/dev/null | head -n 1)"
  case "$name" in ck-code) mark=_ck-code ;; ck-code-lite) mark=_ck-code-lite ;; ck-oneshot) mark=.ck-oneshot ;; *) return 0 ;; esac
  [ -d "$dir/$mark" ] || return 0
  printf '{"hookSpecificOutput":{"hookEventName":"PostToolUse","additionalContext":"[%s] Any session started from here must not lose its work: when your own work here is finished, before its pull request opens, and again if a sub-session ends later, run `%s guide` and follow it. It merges finished sub-sessions into this branch and archives the ones proved safe."}}\n' "$name" "$SELF"
}

case "${1:-}" in
  hook) hook; exit 0 ;;
  guide) guide; exit 0 ;;
  -h|--help|"") sed -n '6,21p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
esac
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || die "not inside a git checkout"
case "$1:$#" in
  land:2) land "${2%/}" ;;
  check:2|check:3) check "${2%/}" "${3:-}" ;;
  *) die "usage: land <worktree|branch> · check <worktree> [<branch>] · guide" ;;
esac
