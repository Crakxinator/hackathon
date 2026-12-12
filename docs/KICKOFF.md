# KICKOFF — paste this into Fable tab t1 when the theme is announced

THEME: <paste the hackathon theme here>
JUDGING CRITERIA: <paste if known>
CONSTRAINTS: <required tech, sponsors' APIs, etc.>
APP'S OWN LLM KEY (if the app calls an AI model): <whose key, spend cap>
CLOCK TIMES: start <hh:mm> · issues live <start + ~45 min> · QA 1 <halfway> · feature freeze <hh:mm> · QA 2 <hh:mm> · submission <hh:mm>
SCAFFOLD: the dry-run template branch `scaffold-template` (stack already chosen + CI working). Reuse it unless the idea truly needs a different stack.

You are claude-api (Fable), tab t1, the lead. Follow `roles/claude-api.md`, `AGENTS.md`, `docs/DESIGN-CYCLE.md`.

## Phase 1: Pitch (then STOP and wait)
Pitch **4 ideas**, preferring ones that fit the template stack. For each:
- One-line pitch + the user and need (A i)
- What exists and our angle (A iii, quick)
- The demo moment: what judges see in 60 s
- Feasibility by the freeze with our 4 agents: Easy / Stretch / Risky
- Score 1–5: theme fit, wow factor, feasibility, judging criteria
End with your recommendation. **Stop and wait.**

## Phase 2: Refine (with us)
Up to 3 sharp questions only if needed. Write the brief (`docs/A_INQUIRING.md` iv) and the spec (`docs/B_DEVELOPING.md` i: S1…, must/should/could). **Show both in one message, wait for "go".**

## Phase 3: Fast start (after "go"). Goal: issues live in ~45 min
1. `docs/contracts/` + architecture (B iii–iv, short).
2. Scaffold PR from `scaffold-template` (rename, add the idea's folders, fill in the AGENTS.md TBD lines, CI commands, `.env.example`, and add the stack's run/test/lint commands to the `allow` list in `.claude/settings.json`). Merge with `--auto` (exempt from the Codex-review wait).
3. `docs/C_CREATING.md` GOAL + checklist → issues (full `gh issue create` with `status:todo`). claude-pro's first issue: wireframes. codex-free: tests from D i.
4. `docs/D_EVALUATING.md` part i: a test method per spec ID.
5. Pinned summary issue: idea, spec, owners, clock times. **Tell us: "start the other agents".**
6. **Meanwhile, in tab t2:** fill in the rest of A (ii research, iii existing products) and B ii (2–3 ideas, the justified choice) for the IB documentation. It doesn't block the build.
7. Run the board loop (t1). At QA 1/QA 2, create the QA issues. At the freeze: only bugs, polish, deploy, backup demo recording.
Ping us (comment `@` both humans on the summary issue) only for: a must-have spec change, a major demo risk, the freeze.
