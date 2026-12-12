# FrameFlow | C · Creating

**Goal** — Load a butterfly, reshape one wing, generate 24 inbetweens, compare timing and play a seamless loop in under 60 seconds. Export a GIF if time permits.

## i. Work queue
Each row is one GitHub issue. Publish wave 1 after the scaffold merges. Publish UI after wireframes, integration after core, route, seed and UI, then export. Each owner uses a separate worktree. Fable t1 coordinates, t2 builds.

| Wave | Owner | Serves | Task | Files | Done when | Estimate | Done |
|---|---|---|---|---|---|---|---|
| 1 | claude-pro | S1 S3 S4 S5 S6 S7 | Wireframe the animation studio | docs/wireframes.md | Show editor, pose switch, preset, timing, playback, download and empty, loading and retry states. Map controls to specs. | 10m | [ ] |
| 1 | claude-api | S2 S3 | Interpolate matched poses | backend/core/tween.mjs and backend/core/tween.test.mjs | Export tween per contract. Test exact endpoints, midpoint, smooth quarter, limits and immutable inputs. | 25m | [ ] |
| 1 | codex-pro | S2 S5 | Validate and serve tween requests | backend/routes/tween.mjs, backend/models/tween.mjs, tests/backend/tween.test.mjs | Export handleTween per contract. Test using injected generator, malformed JSON, mismatches, bounds, oversized inputs and success. Include sample request and response in PR. | 35m | [ ] |
| 1 | codex-free | S2 S4 | Draw the butterfly preset | seed/butterfly.json and tests/spec/test_S4_preset.test.mjs | Provide a symmetric butterfly with narrow and open wings, stationary body and matching IDs. Assert point bounds, topology, count and easing with node:test. | 20m | [ ] |
| ui | claude-pro | S1 S3 S4 S5 | Build canvas and timeline | frontend/index.html, frontend/style.css and frontend/editor.js | Draw, undo, duplicate, drag, load preset, scrub and loop. Use fetch per contract. Label temporary mocks and preserve edits on errors. | 75m | [ ] |
| integration | claude-pro | S1 S2 S3 S4 S5 | Connect and rehearse live playback | frontend/ | Remove mocks. Complete timed demo against real endpoint and document browser checks in PR. | 20m | [ ] |
| integration | codex-free | S2 S3 S5 | Add black-box spec checks | tests/spec/test_S2_S3_S5.test.mjs | Import makeServer from scripts/server.mjs on a random local port. Assert the contract examples, preset, easing, bad inputs and 413. Close server after tests. | 20m | [ ] |
| export | claude-pro | S6 | Export looping GIF | frontend/ | Download a playable 640 by 480 GIF with the same ping-pong sequence. Verify offline. | 40m | [ ] |
| image | claude-api | S8 | Warp module | frontend/lib/warp.mjs and frontend/lib/warp.test.mjs | Export makeGrid and drawWarped per contract. Test grid shape, limits and exact affine corner mapping. | 30m | [ ] |
| image | codex-free | S8 | Sample image | seed/sample.svg and tests/spec/test_S8_sample.test.mjs | A colourful SVG butterfly with filled wings, under 50 KB, 400×300 viewBox. Test it is valid SVG served at /seed/sample.svg. | 20m | [ ] |
| image-ui | claude-pro | S8 | Image mode in the studio | frontend/ | Upload and sample buttons, grid overlay, drag in B, warped playback and GIF. Starts after export merges (same editor.js). | 90m | [ ] |

## ii–iii. Coordination
Clock times are unconfirmed. QA 1 halfway, feature freeze before QA 2, then bugs, polish and demo recording only. At each QA create independent review issues per D. Pin the summary and link each published issue there. Defer S7 until the main demo works.

## iv. Changes
Record scope changes in DECISIONS.md.
