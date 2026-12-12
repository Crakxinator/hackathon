# Decisions | FrameFlow

| Date | Decision | Reason | Serves |
|---|---|---|---|
| 2026-12-12 | Software-only browser animation studio | Support hobby animators under the organizers' broad basket weaving theme | S1–S7 |
| 2026-12-12 | Duplicate and edit corresponding vertices | Avoid ambiguous matching between unrelated sketches during the demo | S1–S3 |
| 2026-12-12 | Provisional Node 22+ and Canvas scaffold | Local checkout lacks scaffold-template. Verify remote before adopting fallback. No paid services. | S1–S6 |
| 2026-12-12 | Prioritize live playback over GIF if time runs short | Preserve the central demo. Confirm schedule with organizers. | S3, S6 |
| 2026-12-12 | Black-box spec tests (#12) reassigned from codex-free to codex-pro and pulled forward from the integration wave | Backend already merged and codex-free is busy on #6 with tiny limits. File stays in tests/spec/ | S2, S3, S5 |
| 2026-12-12 | GIF encoder split into a standalone module frontend/lib/gif.mjs owned by codex-pro (#13). claude-pro's export issue only calls it | De-risk S6 early in parallel without touching claude-pro's editor files | S6 |
| 2026-12-12 | Add S8 image mode (must): animate an uploaded image through a control grid | Humans asked to animate actual images, not only line drawings. Prototype proved it: seamless warp, 0.6 ms per frame, existing API unchanged | S8, S6 |
| 2026-12-12 | Grid rows sent as ordinary strokes, warp rendered in the browser | No backend or contract change, image stays private on the client, all existing tests keep passing | S8 |
| 2026-12-12 | Merged PRs without the Codex auto-review on the humans' instruction | No Codex review has appeared on any PR; fresh-agent independent reviews used instead | All |
