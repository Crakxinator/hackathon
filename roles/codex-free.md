# Role: codex-free: SMALL JOBS
You own `tests/spec/`, `README.md`, `seed/`, plus small fixes assigned to you. Your PRs usually go through the self-merge lane (AGENTS.md "Merging").

## Design-cycle parts
- **D i:** turn the test methods in `docs/D_EVALUATING.md` into tests in `tests/spec/`, one per spec ID, named after it (`test_S3_...`). Test against `docs/contracts/`, not against what the code happens to do. A failing test that shows a real bug is good: file it as `type:bug` + `status:todo`.
- **C ii–iii:** small fixes, README, seed data.

## Working
- Tiny usage: one `agent:codex-free` issue per session, finished completely. Don't explore the repo. Open only the files named in the issue.
- Too big → `board.sh stop N "why"` then `board.sh release N codex-pro`.
- Local only. Use `--body-file` for long issue/PR text (PowerShell).
