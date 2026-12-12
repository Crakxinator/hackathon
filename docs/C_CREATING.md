# FrameFlow | C · Creating

**Goal** — Load a butterfly, reshape one wing, generate 24 inbetweens, compare timing and play a seamless loop in under 60 seconds. Export a GIF if time permits.

## i. Work queue
Each row is one GitHub issue. Publish wave 1 after the scaffold merges. Publish UI after wireframes, integration after core, route, seed and UI, then export. Each owner uses a separate worktree. Fable t1 coordinates, t2 builds.

| Wave | Owner | Serves | Task | Files | Done when | Estimate | Done |
|---|---|---|---|---|---|---|---|
| 1 | claude-pro | S1 S3 S4 S5 S6 S7 | Wireframe the animation studio | docs/wireframes.md | Show editor, pose switch, preset, timing, playback, download and empty, loading and retry states. Map controls to specs. | 10m | [x] |
| 1 | claude-api | S2 S3 | Interpolate matched poses | backend/core/tween.mjs and backend/core/tween.test.mjs | Export tween per contract. Test exact endpoints, midpoint, smooth quarter, limits and immutable inputs. | 25m | [x] |
| 1 | codex-pro | S2 S5 | Validate and serve tween requests | backend/routes/tween.mjs, backend/models/tween.mjs, tests/backend/tween.test.mjs | Export handleTween per contract. Test using injected generator, malformed JSON, mismatches, bounds, oversized inputs and success. Include sample request and response in PR. | 35m | [x] |
| 1 | codex-free | S2 S4 | Draw the butterfly preset | seed/butterfly.json and tests/spec/test_S4_preset.test.mjs | Provide a symmetric butterfly with narrow and open wings, stationary body and matching IDs. Assert point bounds, topology, count and easing with node:test. | 20m | [x] |
| ui | claude-pro | S1 S3 S4 S5 | Build canvas and timeline | frontend/index.html, frontend/style.css and frontend/editor.js | Draw, undo, duplicate, drag, load preset, scrub and loop. Use fetch per contract. Label temporary mocks and preserve edits on errors. | 75m | [x] |
| integration | claude-pro | S1 S2 S3 S4 S5 | Connect and rehearse live playback | frontend/ | Remove mocks. Complete timed demo against real endpoint and document browser checks in PR. | 20m | [x] |
| integration | codex-free | S2 S3 S5 | Add black-box spec checks | tests/spec/test_S2_S3_S5.test.mjs | Import makeServer from scripts/server.mjs on a random local port. Assert the contract examples, preset, easing, bad inputs and 413. Close server after tests. | 20m | [x] |
| export | claude-pro | S6 | Export looping GIF | frontend/ | Download a playable 640 by 480 GIF with the same ping-pong sequence. Verify offline. | 40m | [x] |
| image | claude-api | S8 | Warp module | frontend/lib/warp.mjs and frontend/lib/warp.test.mjs | Export makeGrid and drawWarped per contract. Test grid shape, limits and exact affine corner mapping. | 30m | [x] |
| image | codex-free | S8 | Sample image | seed/sample.svg and tests/spec/test_S8_sample.test.mjs | A colourful SVG butterfly with filled wings, under 50 KB, 400×300 viewBox. Test it is valid SVG served at /seed/sample.svg. | 20m | [x] |
| image-ui | claude-pro | S8 | Image mode in the studio | frontend/ | Upload and sample buttons, grid overlay, drag in B, warped playback and GIF. Starts after export merges (same editor.js). | 90m | [x] |
| hobby | claude-api | S9 | Motion presets module | frontend/lib/motions.mjs and frontend/lib/motions.test.mjs | Export MOTIONS and applyMotion(rest, name) returning pose B for Sway, Breathe, Wave, Flutter. Test bounds, shape and validator. | 45m | [x] |
| hobby | codex-free | S10 | Craft sample images | seed/crafts/basket.svg, seed/crafts/knit.svg, seed/crafts/watercolour.svg, seed/crafts/pot.svg and tests/spec/test_S10_crafts.test.mjs | Four colourful illustrations, 400×300 viewBox, under 50 KB each, no scripts or external refs. Test each is served and valid. | 40m | [x] |
| hobby | codex-pro | S11 | Adaptive GIF palette | frontend/lib/gif.mjs and frontend/lib/gif.test.mjs | Build a palette from the frames (e.g. median cut, up to 256 colours, white exact) instead of the fixed 3-3-2 palette. Keep the API. Round-trip and banding tests. | 60m | [x] |
| hobby-ui | claude-pro | S9 S10 S12 | Hobby studio UI: motions, crafts, learn | frontend/ | Motion buttons in image mode (calls applyMotion then Generate), a craft sample picker, a Learn panel with 3 lessons. Starts when S9 and S10 merge. | 90m | [x] |
| hobby-ui2 | claude-pro | S13 | Gallery and daily prompt | frontend/ | localStorage gallery of the last 12 exports (thumbnails, re-download), daily prompt from a list. After hobby-ui. | 60m | [x] |
| polish | claude-api | S9 S12 | Tagline and Motion placement | frontend/index.html | Hobby tagline; Motion under Pose | 15m | [x] |
| polish | claude-api | S1–S13 | Visual redesign (craft-community palette) | frontend/index.html, frontend/style.css | Colours sampled from Ravelry and LoveCrafts; same ids; full regression | 90m | [x] |
| move | claude-api | S14 | Move tool | frontend/ | Drag a drawing and it animates in that direction | 60m | [x] |

## ii–iii. Coordination
Clock times are unconfirmed. QA 1 halfway, feature freeze before QA 2, then bugs, polish and demo recording only. At each QA create independent review issues per D. Pin the summary and link each published issue there. Defer S7 until the main demo works.

## iv. Changes
Record scope changes in DECISIONS.md.
