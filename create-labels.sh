#!/usr/bin/env bash
# Run once inside the hackathon repo folder (needs gh logged in).
# Creates every label the message board uses. Safe to re-run (--force updates existing ones).
set -e
mk() { gh label create "$1" --color "$2" --description "$3" --force; }

mk "agent:claude-api"  "5319e7" "Claude API (Fable) - lead"
mk "agent:claude-pro"  "a371f7" "Claude Pro - frontend + integration"
mk "agent:codex-pro"   "0e8a16" "Codex Pro - parallel builder"
mk "agent:codex-free"  "84b6eb" "Codex Free - small jobs"

mk "status:todo"       "ededed" "Not started"
mk "status:doing"      "fbca04" "Claimed, in progress"
mk "status:blocked"    "d93f0b" "Waiting on another issue"
mk "status:review"     "1d76db" "PR open, needs review"
mk "status:done"       "0e8a16" "Merged"

mk "type:task"         "c5def5" "Work item"
mk "type:request"      "f9d0c4" "One agent needs something from another"
mk "type:question"     "d4c5f9" "Needs an answer"
mk "type:bug"          "b60205" "Something is broken"

echo "All labels created."
