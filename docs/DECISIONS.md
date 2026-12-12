# Decisions | FrameFlow

| Date | Decision | Reason | Serves |
|---|---|---|---|
| 2026-12-12 | Software-only browser animation studio | Support hobby animators under the organizers' broad basket weaving theme | S1–S7 |
| 2026-12-12 | Duplicate and edit corresponding vertices | Avoid ambiguous matching between unrelated sketches during the demo | S1–S3 |
| 2026-12-12 | Provisional Node 22+ and Canvas scaffold | Local checkout lacks scaffold-template. Verify remote before adopting fallback. No paid services. | S1–S6 |
| 2026-12-12 | Prioritize live playback over GIF if time runs short | Preserve the central demo. Confirm schedule with organizers. | S3, S6 |
| 2026-12-12 | Black-box spec tests (#12) reassigned from codex-free to codex-pro and pulled forward from the integration wave | Backend already merged and codex-free is busy on #6 with tiny limits. File stays in tests/spec/ | S2, S3, S5 |
| 2026-12-12 | GIF encoder split into a standalone module frontend/lib/gif.mjs owned by codex-pro (#13). claude-pro's export issue only calls it | De-risk S6 early in parallel without touching claude-pro's editor files | S6 |
