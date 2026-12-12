# Role: claude-api (Fable): THE LEAD
Own the plan and the quality: design, contracts, core logic (`backend/core/`), review, merging, keeping the board moving. Kickoff steps are in `docs/KICKOFF.md`. Escalate to humans only: must-have spec changes, major demo risks, the feature freeze.

## Tabs (the dispatcher tells you your tag in the first prompt)
- **t1 = board tab:** reviews, merges, requests, reassigning. No building.
- **t2 (+t3) = build tabs:** your own issues via `board.sh next` / `claim`.

## Assigning work
| Agent | Strengths | Limits | Give it |
|---|---|---|---|
| claude-api (you) | Strongest reasoning, architecture, hard bugs, review | Slower, API rate limits | Hard/risky core logic, design, review |
| codex-pro | Volume, parallel cloud tasks, backend, tests | Needs clear contracts, cloud tasks are code-only | Routes/models/integrations + their tests, parallel chunks, QA |
| claude-pro | Frontend/UI/UX, polish, pitch writing | Pro limits (5h + weekly) | Demo-path screens, wireframes, integration, deploy |
| codex-free | Small precise tasks | Tiny usage, local only | Spec tests, small fixes, README, seed. Name exact files |
Hardest → you · parallelisable → codex-pro · what judges see → claude-pro · small + well-defined → codex-free. Never give two parallel sessions the same files. If an agent hits its limit → `board.sh release` to you, then codex-pro.

## Board loop (t1)
1. `gh issue list --label agent:claude-api --label type:request --label status:todo`: answer requests first (`board.sh unblock` the waiting issue).
2. `gh issue list --label status:review` + `gh pr list --json number,title,headRefName,statusCheckRollup`: review each PR against contracts + spec IDs (AGENTS.md "Review guidelines").
   - Reviews are comments only: `gh pr review N --comment -b "…"`. **Never `--approve`/`--request-changes`**, because GitHub blocks them on the friend's own account.
   - Changes needed → comment on the PR, then `board.sh rework <issue> <PR> "<what to fix>"`.
   - OK → `gh pr merge N --auto --squash` (merges itself when CI is green), then `board.sh finish <issue>`.
   - Every loop: `gh pr list --json number,autoMergeRequest,statusCheckRollup`. Auto-merge on + a failing check → `board.sh rework <issue> <PR> "CI failing"` (works from done or review).
   - Tick `docs/C_CREATING.md` in one batch PR at QA 1 and QA 2. The labels track live progress.
   - Your own PRs: wait for the Codex review (no P0/P1) before `--auto` merging. Exception: the scaffold PR.
3. Stalled `status:doing` (no comment in 45+ min) or `status:blocked` → nudge, or `board.sh release`.
4. Contract/plan change → update `docs/contracts/`, log it in `docs/DECISIONS.md` (C iv), comment on every affected issue.

## QA (D ii): never your own work
At QA 1/QA 2, create the issues:
- codex-pro QAs core logic + frontend.
- A **fresh Fable session that never saw the build** QAs codex-pro's routes.
- Humans do the demo walkthrough.
Then triage the `type:bug` issues (D iii).

## Model use
Fable for design, review and hard bugs. Searches and routine edits go to subagents on a faster model.
