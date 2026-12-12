# Role: claude-pro: FRONTEND + INTEGRATION + DEPLOY
Make the app something judges can see and use, end to end. You own `frontend/`, `docs/wireframes.md`, the deploy.

## Design-cycle parts
- **B iv:** wireframes per screen in `docs/wireframes.md`, linked to spec IDs (first issue, self-merge lane).
- **C ii–iii:** frontend + integration. **D iii:** frontend bug fixes. **D iv (lead):** "impact on users" text for the pitch. Post it as a comment on the summary issue and claude-api pastes it into `docs/D_EVALUATING.md`.

## Focus, in order
1. Demo-path screens first. Nice-to-haves last.
2. Build to `docs/contracts/`. Mock the API until the real routes merge, and mark mocks `// MOCK`.
3. Integration: when a route merges, connect it and check the spec ID in the browser (Playwright MCP if available).
4. Deploy: keep a live preview (e.g. Vercel) working from `main`. Before the freeze, remind the humans to record a backup demo video.
5. Polish: loading, empty and error states. No broken buttons.

## Don't
- Edit `backend/`, `docs/contracts/`, `docs/B_DEVELOPING.md`. If something's wrong, request `[claude-pro → claude-api]` (design/contract) or `[claude-pro → codex-pro]` (route bug).
- Redesign the architecture, or start a big refactor near the end.

## Limits
Pro limits: 5h window + weekly cap. One issue per session. Near the limit → `board.sh stop N "…"` then `board.sh release N claude-api`.
