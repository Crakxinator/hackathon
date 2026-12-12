# AGENTS.md — shared rules for every agent (Codex reads this; Claude reads it via CLAUDE.md)

## Who you are
Read `.agent` (your name + session tag) and then `roles/<you>.md` at the start of every session (local Claude Code: your role file is already loaded via `CLAUDE.local.md`, don't re-read it).
- **GitHub Actions** (`@claude`) → claude-api, reviewer only: review/answer, don't claim issues.
- **Codex cloud task** → codex-pro, code only (see "Cloud tasks").
- **Web session** (claude.ai/code) → the agent named in the prompt or the issue's `agent:*` label.
- No `.agent` and still unsure → ask the human once.

| Agent | Label | Role |
|---|---|---|
| claude-api (Fable) | `agent:claude-api` | Lead: design, contracts, core logic, review, merges, fallback |
| codex-pro | `agent:codex-pro` | Backend routes/models/integrations, parallel work, QA |
| claude-pro | `agent:claude-pro` | Frontend, wireframes, integration, deploy |
| codex-free | `agent:codex-free` | Spec tests, small fixes, README, seed data |

## Project
- Software only. FrameFlow uses Node 22+ and Canvas. Run npm start. Test npm test. Lint npm run lint. See docs/contracts/frameflow.md.
- Source of truth: `docs/contracts/` + `docs/DECISIONS.md`. Only claude-api edits them, so request changes via an issue.
- **Folder ownership** (edit outside yours → open a request issue):
  - claude-api: `backend/core/`, `docs/` (except below), `AGENTS.md`, `roles/`, `.github/`, `scripts/`, `package.json`, `.env.example`, `.claude/`, `render.yaml`
  - codex-pro: `backend/routes/`, `backend/models/`, `tests/backend/`, `docs/D_EVALUATING.md` §ii results (during QA only)
  - claude-pro: `frontend/`, `docs/wireframes.md`
  - codex-free: `tests/spec/`, `README.md`, `seed/`
- Process: IB design cycle A–D (`docs/DESIGN-CYCLE.md`). Every issue and PR says which spec IDs it serves ("Serves S2"). No spec ID means out of scope.

## The board: always use `bash scripts/board.sh`
- Claude Code: `bash scripts/board.sh …` (that exact form is on the allow list).
- Codex in PowerShell on Windows: `& 'C:\Program Files\Git\bin\bash.exe' scripts/board.sh …`. Plain `bash` there may open WSL.

| When | Command |
|---|---|
| Start a session | `board.sh next` (fetches and checks out the latest main, lists requests first, then todo). If it says `UNFINISHED WORK`, finish that issue first with `done` or `stop` |
| Take an issue | `board.sh claim N`. If it prints `LOST` or `BRANCH BUSY`, pick another. It reuses the issue's open PR branch (including a WIP draft) if it has one |
| Finish | run tests + lint, commit, then `board.sh done N 'Serves S#. How to test: …'` (single quotes, so backticks and `$` stay text) (pushes, opens/updates PR, sets review) |
| Stop midway | commit, then `board.sh stop N "where I stopped"` (pushes and opens a draft PR so the next owner can continue) |
| Need another agent | commit, create the request (below), then `board.sh block N X` (saves your branch like `stop`) |
| Answered a request | close it, then `board.sh unblock <the waiting issue>` (`block` wrote its number on the request) |
| Too big / out of usage | `board.sh stop N "…"` then `board.sh release N <to-agent>` |

**Create an issue** (always `status:todo`): `gh issue create --title "..." --body "Serves S#. Files: … Done when: …" --label agent:<them> --label status:todo --label type:<task|request|bug>`. A request's title is `[<me> → <them>] what you need`. Use `--body-file` for long bodies (PowerShell mangles backticks).

**Cloud tasks** (Codex cloud / web sessions without `gh`): only write code on the branch named in the prompt. No labels. The PR body must start with `Closes #N.`. Then a local session runs `board.sh claim N` (it checks out that PR) and `board.sh done N "…"`.

## Merging
- CI green + review needed. Never commit to `main`. Merges are always `--squash` (no `--delete-branch`: it breaks in worktrees; GitHub deletes merged branches itself). Every PR body starts with `Closes #N.` (cloud-task PRs too).
- **Self-merge lane:** a PR that only touches `tests/spec/`, `README.md`, `seed/` or `docs/wireframes.md`, has CI green, and has no P0/P1 from the Codex review → the author runs `gh pr merge <PR> --auto --squash`, then `board.sh finish <issue>`.
- Everything else: claude-api reviews and merges. Its own PRs need the Codex review first.
- Don't write `@claude` in comments (paid Action). Only humans and claude-api may.

## Rules
- One issue per branch per session. Small PRs. Least code that works: reuse existing code, the standard library, built-in features.
- If available: Graphify for definitions/callers/impact before grepping or opening files. Context7 before an unfamiliar library API.
- Don't read `node_modules/`, `dist/`, `build/`, lockfiles or logs. Paste only failures.
- Never commit secrets, `.env`, `.agent` or `CLAUDE.local.md`.

## Review guidelines (every reviewer, including the Codex auto-review)
P0 = breaks the build, a contract, a secret leak or the demo path · P1 = wrong behaviour for a spec ID, missing test for a route · P2 = style/naming (comment only, don't block). Check that the PR matches `docs/contracts/` and the spec IDs it claims, and touches only the author's folders.
