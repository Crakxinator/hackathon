# FrameFlow dispatch | Fable t1

FrameFlow has the go-ahead. Start with [the queue](C_CREATING.md), [specs](B_DEVELOPING.md) and [v1 API](contracts/frameflow.md). No development issues were published from the offline session.

1. Keep this checkout intact. Use a separate clean Fable worktree with its own ignored identity. Run board.sh next there. Inspect remote scaffold-template if present and reconcile its stack with the proposed zero-dependency scaffold before publishing. Check labels and existing issues first.
2. From the prepared checkout run `node scripts/frameflow-issues.mjs scaffold --publish` once. In the clean worktree use board.sh claim N for that issue. Copy only the files below into the claimed branch, checking upstream changes first. No commits to main.
3. Run npm run lint and npm test with LIVE_HTTP=1. Commit, use board.sh done N with spec IDs and test instructions, follow scaffold review and CI rules, squash merge and finish. Never include private identity files.
4. On updated main preview `node scripts/frameflow-issues.mjs 1` and add `--publish` to create four independent issues. Pin a summary with the links, demo goal, confirmed clock times and owners. Tell the team to start. Fable t2 takes core. Each other role runs board.sh next then claim in its own worktree.
5. Repeat with ui, integration and export when the prerequisites in C are met. Rehearse on localhost with npm start. Clock times and official scoring remain unknown.

## Prepared scaffold files
- AGENTS.md, package.json, .env.example, .claude/settings.json, .github/workflows/ci.yml
- docs/A_INQUIRING.md, docs/B_DEVELOPING.md, docs/C_CREATING.md, docs/D_EVALUATING.md, docs/DECISIONS.md, docs/contracts/frameflow.md, docs/FRAMEFLOW_START.md
- scripts/check.mjs, scripts/server.mjs, scripts/server.test.mjs, scripts/frameflow-issues.mjs

Windows board command prefix: `& 'C:\Program Files\Git\bin\bash.exe' scripts/board.sh`. The issue preview does not require GitHub.
