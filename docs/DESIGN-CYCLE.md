# Design cycle (IB Criteria A–D) — how this project runs

Every feature and the project as a whole go A → B → C → D. D's results feed back into A/B for the next round (iterate).

| Criterion | Doc | Owner | Done when |
|---|---|---|---|
| **A: Inquiring & analysing** | `docs/A_INQUIRING.md` | Fable + humans | Design brief agreed by both humans |
| **B: Developing ideas** | `docs/B_DEVELOPING.md` + `docs/contracts/` + `docs/wireframes.md` | Fable (lead); claude-pro does wireframes | Spec, chosen design, contracts merged |
| **C: Creating the solution** | `docs/C_CREATING.md` + GitHub issues + `docs/DECISIONS.md` | Fable plans; all 4 agents build | Every checklist item has a merged PR |
| **D: Evaluating** | `docs/D_EVALUATING.md` | Independent QA: nobody checks their own code (see D ii) + humans | Every spec criterion tested and evaluated |

## Kickoff flow
Theme → Fable pitches 4 ideas → **humans pick + refine** → Fable writes brief + spec → **humans say "go"** → agents run A–D on their own (prompt: `docs/KICKOFF.md`).

## Who does each strand
**Lead** = does the work · **Help** = contributes · **Approve** = must agree before moving on. "Humans" = me + my teammate.

| Strand | Lead | Help | Approve |
|---|---|---|---|
| **A i** Explain the need | Humans | Fable writes it up | Humans |
| **A ii** Research (prioritised) | Fable | Humans (what they know about the users) | — |
| **A iii** Analyse existing products | Fable | — | — |
| **A iv** Design brief | Fable drafts | — | Humans |
| **B i** Design specification (S1, S2…) | Fable | Humans add must-haves | Humans |
| **B ii** Range of ideas (2–3) | Fable | Codex Pro: quick feasibility check of backend options | Fable |
| **B iii** Chosen design + justification | Fable | — | Fable (humans already picked the idea) |
| **B iv** Planning drawings | Fable: architecture, data flow, `docs/contracts/` · Claude Pro: wireframes in `docs/wireframes.md` (its first issue) | — | Fable |
| **C i** Logical plan (GOAL + checklist → issues, assigned via the capability table in `roles/claude-api.md`) | Fable | — | Fable |
| **C ii–iii** Build + follow the plan | Fable: scaffold + `backend/core/` · Codex Pro: `backend/routes/` + `backend/models/` + `tests/backend/` · Claude Pro: frontend, integration, deploy · Codex Free: small fixes, README, `seed/` | Fable reviews (comments only), Codex auto-reviews every PR | Fable merges with `--auto`. Self-merge lane for tests/README/seed/wireframes (AGENTS.md) |
| **C iv** Justify changes (`docs/DECISIONS.md`) | Fable (others request a change via an issue) | — | Fable |
| **D i** Testing methods | Fable writes them at kickoff | Codex Free turns them into `tests/spec/` | — |
| **D ii** Evaluate against spec (QA) | Codex Pro: core logic + frontend (writes §ii results) · a fresh Fable session (never saw the build): Codex Pro's routes | Humans: demo walkthrough | — |
| **D iii** Improvements | Fable (from D ii results) | All agents fix the bugs | Fable (escalates must-have cuts to humans) |
| **D iv** Impact | Claude Pro (posts it on the summary issue; Fable pastes it in) | Humans (for the pitch) | Humans |

## A: Inquiring & analysing
- **i. Need:** who has the problem and why it matters (justify it).
- **ii. Research:** what we need to find out, prioritised (users, tech, constraints).
- **iii. Existing products:** 2–4 existing solutions. What they do well and badly, and our gap.
- **iv. Design brief:** one paragraph on what we'll build, for whom, and why it's better.

## B: Developing ideas
- **i. Design specification:** numbered, *measurable* success criteria (e.g. "S3: answer appears in < 3 s"). These become the checklist (C) and the tests (D).
- **ii. Range of ideas:** 2–3 feasible concepts (different approaches or stacks), each with pros and cons against the spec.
- **iii. Chosen design:** pick one and justify it against the spec.
- **iv. Planning drawings:** architecture diagram, data flow, UI wireframes for each screen (`docs/wireframes.md`), API contracts (`docs/contracts/`).

## C: Creating the solution
- **i. Logical plan:** checklist + one-line GOAL, each item linked to spec criteria, with time estimates and the agent responsible → turned into GitHub issues.
- **ii. Technical skills:** the agents build. PRs show working, tested code.
- **iii. Follow the plan:** issues closed in order and the checklist ticked.
- **iv. Justify changes:** every change to the design or plan is logged in `docs/DECISIONS.md` with the reason.

## D: Evaluating
- **i. Testing methods:** for each spec criterion, how it's tested (automated test, manual check, user test) and what counts as pass.
- **ii. Evaluate success:** results table, spec criterion → pass/partial/fail + evidence (screenshot, test output).
- **iii. Improvements:** what we'd fix or add next, ordered by impact.
- **iv. Impact:** effect on the target users. This feeds straight into the pitch.
- Failures become `type:bug` issues. Fix them, then re-test only the failed criteria.

## Hackathon timing
Use the fixed clock times in `docs/KICKOFF.md`: brief + spec + contracts + scaffold → issues live ≈ 45 min (A ii–iii and B ii are finished in parallel by Fable t2) · C most of the time · QA 1 at the halfway point · freeze · QA 2 · demo.
