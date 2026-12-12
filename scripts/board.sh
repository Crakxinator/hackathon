#!/usr/bin/env bash
# Board helper: one command per board action. Needs a gitignored `.agent` file in the
# worktree root containing "<agent> <tag>", e.g. "claude-pro t1" (copy it; don't create it with PowerShell `>`).
# Claude Code: `bash scripts/board.sh ...`
# Codex / PowerShell on Windows: & 'C:\Program Files\Git\bin\bash.exe' scripts/board.sh ...   (plain `bash` may open WSL)
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
[ -f .agent ] || { echo "no .agent file in $(pwd): copy it from local-identity/"; exit 1; }
read -r ME TAG _ <<< "$(tr -d '\r' < .agent | sed '1s/^\xEF\xBB\xBF//')" || true
case ${ME:-} in claude-api|claude-pro|codex-pro|codex-free) ;; *) echo "bad .agent: [${ME:-}]"; exit 1 ;; esac
ID="$ME ${TAG:-} #$RANDOM$RANDOM"   # random suffix: two tabs with the same tag still can't both win a claim

mv_(){ gh issue edit "$1" --remove-label "status:$2" --add-label "status:$3" >/dev/null; }
status_(){ gh issue view "$1" --json labels -q '[.labels[].name|select(startswith("status:"))][0] // ""'; }
agent_(){ gh issue view "$1" --json labels -q '[.labels[].name|select(startswith("agent:"))][0] // ""'; }
to_todo(){ local st; st=$(status_ "$1"); if [ -n "$st" ] && [ "$st" != status:todo ]; then mv_ "$1" "${st#status:}" todo; fi; }
open_pr(){ [ "$(gh pr view --json state -q .state 2>/dev/null)" = OPEN ]; }
on_branch(){ git symbolic-ref -q HEAD >/dev/null; }
save_(){ if on_branch; then   # push the work + draft PR so whoever claims it next gets the branch
  git push -q -u origin HEAD
  open_pr || gh pr create --draft --title "#$1 WIP: $(gh issue view "$1" --json title -q .title)" --body "Closes #$1. WIP: $2" >/dev/null 2>&1 \
    || echo "(no commits yet, so no draft PR)"
  git checkout -q --detach; fi; }
clean_(){ local br; br=$(git branch --show-current)   # refuse to start while an earlier issue's work is still here
  if { [ -n "$br" ] && [ "$br" != main ]; } || [ -n "$(git status --porcelain)" ]; then
    echo "UNFINISHED WORK on '${br:-detached HEAD}': commit it, then board.sh done N or stop N for that issue first"; exit 1; fi; }

case ${1:-} in
  next)    clean_; git fetch -q origin && git checkout -q --detach origin/main
           echo "== requests for $ME =="; gh issue list -l "agent:$ME" -l type:request -l status:todo
           echo "== todo for $ME ==";     gh issue list -l "agent:$ME" -l status:todo --search "-label:type:request" ;;
  claim)   N=$2; clean_
           [ "$(status_ "$N")" = status:todo ] || { echo "NOT TODO: pick another issue"; exit 1; }
           mv_ "$N" todo doing; gh issue comment "$N" -b "claimed by $ID" >/dev/null
           # first claim since the last reset (stopped / changes requested / unblocked / released)
           first=$(gh issue view "$N" --json comments -q '[.comments[].body] as $b | ([range(0;$b|length)|select($b[.]|test("^(stopped \\(|released to |unblocked$|changes requested on PR)"))]|last // -1) as $r | [range($r+1;$b|length)|$b[.]|select(startswith("claimed by"))][0] // ""')
           if [ "$(printf %s "$first" | tr -d '\r')" != "claimed by $ID" ]; then
             gh issue comment "$N" -b "backing off ($ID)" >/dev/null; echo "LOST: pick another issue"; exit 1; fi
           git fetch -q origin
           PR=$(gh pr list --state open -L 200 --json number,body -q ".[]|select(.body|startswith(\"Closes #$N.\"))|.number" | head -1)
           if [ -n "$PR" ]; then ok=0; gh pr checkout "$PR" && ok=1
           else ok=0; { git checkout -q -b "$ME/$N" origin/main 2>/dev/null || git checkout -q "$ME/$N"; } && ok=1; fi
           if [ "$ok" != 1 ]; then
             gh issue comment "$N" -b "stopped ($ME): branch is checked out in another worktree" >/dev/null; mv_ "$N" doing todo
             echo "BRANCH BUSY: another worktree has this branch. Run board.sh stop/done there, or pick another issue"; exit 1; fi
           gh issue view "$N" --comments ;;
  done)    N=$2; shift 2; git push -q -u origin HEAD
           T="#$N: $(gh issue view "$N" --json title -q .title)"
           if open_pr; then gh pr ready >/dev/null 2>&1 || true; gh pr edit --title "$T" --body "Closes #$N. $*" >/dev/null
           else gh pr create --title "$T" --body "Closes #$N. $*" >/dev/null; fi
           gh issue comment "$N" -b "$*" >/dev/null; mv_ "$N" doing review
           git checkout -q --detach; echo "PR ready for review" ;;
  stop)    N=$2; shift 2; save_ "$N" "$*"
           gh issue comment "$N" -b "stopped ($ME): $*" >/dev/null; mv_ "$N" doing todo ;;
  block)   [ "$(gh issue view "$3" --json state -q .state)" = OPEN ] || { echo "#$3 is already closed: nothing to wait for"; exit 1; }
           gh issue comment "$3" -b "#$2 waits on this. When answered: close this issue, then board.sh unblock $2" >/dev/null
           save_ "$2" "blocked by #$3"; gh issue comment "$2" -b "blocked by #$3" >/dev/null; mv_ "$2" doing blocked ;;
  unblock) [ "$(status_ "$2")" = status:blocked ] || { echo "#$2 is not blocked (yet?): check it before unblocking"; exit 1; }
           gh issue comment "$2" -b "unblocked" >/dev/null; mv_ "$2" blocked todo ;;   # comment first: it resets the claim race
  rework)  gh pr merge "$3" --disable-auto >/dev/null 2>&1 || true   # a failed-CI PR must not merge itself on the next green push
           gh issue comment "$2" -b "changes requested on PR #$3: ${*:4}" >/dev/null; to_todo "$2" ;;   # works from review OR done
  finish)  mv_ "$2" review done ;;
  release) from=$(agent_ "$2")
           gh issue comment "$2" -b "released to $3" >/dev/null
           st=$(status_ "$2"); case $st in status:done|status:blocked) ;; *) to_todo "$2" ;; esac   # blocked stays blocked
           if [ "$from" = "agent:$3" ]; then :
           elif [ -n "$from" ]; then gh issue edit "$2" --remove-label "$from" --add-label "agent:$3" >/dev/null
           else gh issue edit "$2" --add-label "agent:$3" >/dev/null; fi ;;
  *) echo "usage: next | claim N | done N <summary + how to test> | stop N <where> | block N X | unblock N | rework N PR <why> | finish N | release N <to-agent>"; exit 2 ;;
esac
