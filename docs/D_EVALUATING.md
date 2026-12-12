# FrameFlow | D · Evaluating

## i. Test plan
| ID | Method and pass condition |
|---|---|
| S1 | Draw three lines, undo one, duplicate and drag a B vertex. Compare A before and after. Only B moved and two strokes remain. |
| S2 | Compare the exact contract example, test counts 1, 24, 48 and ensure input stays unchanged. Time a warm preset POST. Expect 26 frames in under 1 s for count 24. |
| S3 | For x moving from 0 to 64 with count 3, frame 1 gives 16 linear and 10 smooth. Scrub, pause, resume and observe a full ping-pong cycle at 12 fps. |
| S4 | Time a first-time user from opening the editor to playing the butterfly in under 60 s. Change a wing point and regenerate. |
| S5 | POST malformed JSON, mismatched IDs, missing points, count 0, 49 and 1.5, unknown easing and invalid coordinates. Expect structured 400s. Check 413 over 1 MiB. Simulate server failure and retry with edits intact. |
| S6 | Open downloaded GIF offline, verify 640×480, both poses and a repeating 50-frame default cycle. |
| S7 | Toggle the ghost in B and compare exported frames with it enabled and disabled. Expect identical exports visually. |
| S8 | Load the sample image and upload a real PNG. Drag 3 grid points in B, generate 24 smooth. Pass if the image visibly deforms between the poses with no seams or gaps between triangles, the first and last frames match A and B, playback holds 12 fps, the exported GIF shows the warped image, and the network tab shows no image upload. Unit tests: makeGrid shape and limits, affine maps triangle corners exactly. |
| S9 | Load a craft sample, click each motion. Pass if each plays within 10 s of the click, looks like its name (a person can say which one it is), and unit tests show every preset stays in bounds and passes the API validator. |
| S10 | Click each craft sample. Pass if all 4 load in image mode, look like their craft, are under 50 KB and contain no scripts or external references (spec test). |
| S11 | Export a GIF of the watercolour sample and of a photo. Pass if no visible banding in smooth gradients (compare with the 3-3-2 export) and white stays exactly white. Unit round-trip test passes. |
| S12 | Click each lesson. Pass if it loads, plays and explains the principle in at most 2 sentences, and a first-time user can say what slow in and out means afterwards. |
| S13 | Export 2 GIFs, reload the page. Pass if both appear in the gallery and re-download, nothing is sent to the server, and the daily prompt shows. |
| S14 | Draw 2 strokes, choose Move, drag one stroke 150 px right. Pass if it plays without pressing Generate, only that stroke moves, A is unchanged, a click without dragging changes nothing, dragging past the edge is clamped (server returns 200), and dragging an image moves every grid point equally. Unit test: shiftPose bounds, single-stroke move, no mutation; strokeAt hits along lines. |

## ii. Independent results
### QA 1 — core and frontend (#37)

Codex Pro tested [the live app](https://frameflow-7dij.onrender.com) in headless Chrome on 2026-12-12. Timings are single warm runs. Local lint passed and all 52 tests passed with LIVE_HTTP=1. Route checks belong to Fable and first-time user timing belongs to the human testers.

| ID | Result | Evidence | Bug |
|---|---|---|---|
| S1 | pass | Drew three horizontal lines, undid the third and duplicated A. The request retained two strokes per pose. Dragging the first B point from (100,90) to (130,110) left A and all other points unchanged. | — |
| S2 | pass | Live counts 1, 24 and 48 returned 3, 26 and 50 frames with exact endpoints. The example midpoint was [[10,0],[20,10]]. A warm butterfly POST returned 26 frames in 75 ms. | — |
| S3 | pass | For x=0 to 64 and count 3, frame 1 gave 16 linear and 10 smooth. The timeline ran 0 through 49 and wrapped to 0 in 4.136 s (about 12 fps). Paused, scrubbed to display 2/50 and resumed to 6/50. The decoded cycle reversed as recorded under S6. | — |
| S4 | partial | Automated navigation, Load butterfly and Generate reached playback in 0.87 s. Moving a left upper wing vertex disabled stale playback and regeneration played the edited pose. A first-time human run is still needed for the 60 s criterion. | — |
| S5 | pass | Intercepted one Generate request with HTTP 503. The UI offered Retry and retained both poses. Retry sent the identical edited request and played 26 frames. Separate route QA covers invalid requests and size limits. Route QA #38 (fresh agents, live API): 52/52 checks pass, including every invalid input, 413 over 1 MiB and no stack traces. | — |
| S6 | pass | Decoded the downloaded butterfly GIF offline. It was 640×480 with infinite looping, 50 frames and 26 distinct images. Frames 0 and 25 showed folded and open wings. Pixel hashes matched for i and 50−i across the return trip, with neither endpoint doubled. | — |
| S7 | pass | Generated and downloaded the same butterfly with Ghost A toggled in B. The two GIF files were byte-identical. | — |
| S8 | pass | Loaded the sample, then tested a 640×480 PNG with three B points moved. The 24 smooth request sent only grids and options. Frames 0 and 25 matched A and B, and 50 steps took 4.137 s. The GIF showed the warp but also diagonal seams. A solid PNG reproduced 726 lighter pixels in a 185,000-pixel interior region of frame 25. Grid bounds and affine corner tests passed. **Retest after fix #45:** the same solid-PNG scenario on the live site gives all 185,000 interior pixels uniform in frames 0, 12 and 25 (lead), and 0 seam pixels in frames 1, 13 and 26 (claude-pro, independent live check). | [#42](https://github.com/Crakxinator/hackathon/issues/42) fixed |
| S9 | pass | Independent QA 2 (fresh agent, live site, Chrome): on the basket craft each motion (Sway, Breathe, Wave, Flutter) was playing within 132–200 ms of the click and looked like its name. Unit tests: presets stay in bounds and pass the API validator. | — |
| S10 | pass | QA 2: all 4 crafts load in image mode and read as their craft; 2.0–2.6 KB each; no scripts or external references. Spec test serves each over HTTP. | — |
| S11 | pass | QA 2: watercolour + Wave GIF has 250+ colours per frame, background exactly white, gradient steps invisible at 1×. Lead side-by-side: the old 3-3-2 palette banded visibly, the new one does not. Worst case 50 photo-like frames encode in 0.8 s. | — |
| S12 | pass | QA 2: 3 lessons, 2 sentences each; Show me loads an image, sets Smooth and plays in under 0.3 s. The "user can explain slow in and out" check is for the humans. | — |
| S13 | pass | Lead-verified in Chrome (built after QA 2, so not independent): 2 exports appear after a reload, thumbnails decode, re-download and delete work, only POST /api/tween leaves the browser, daily prompt shows. Unit tests: prompt stable per day, newest 12 kept. | — |
| S14 | pass | Lead-verified in Chrome (not independent): dragging one stroke moves exactly that stroke 150 px and auto-plays; empty-space drag moves everything; pose A identical in every request; a click changes nothing; edge drags clamp and the server returns 200; image drags shift every grid point equally. Unit test for shiftPose and strokeAt. | — |

## iii. Improvements
Prioritize broken demo steps, incorrect interpolation and lost edits. Retest affected criteria.

## iv. Impact
FrameFlow is built for hobby animators, art students and anyone who wants to see their own drawing or picture move. Normally, to see how a movement feels you draw the two key poses and then many in-between drawings, which is the slow part. In FrameFlow you draw a pose once, copy it and bend the copy, and the in-betweens appear in under a second. Because the second pose is a copy of the first, every point already has its partner, so there are no bad point matches to fix by hand with shape hints, as there are in Adobe Animate. You can compare Linear and Smooth (slow in, slow out) on the same motion with one click each. Image mode does the same for a PNG, JPG or SVG of up to 20 MB by bending a grid laid over it, and the picture never leaves your browser: only the grid points go to the server. The result downloads as a looping GIF you can share or open offline. The limits: both poses must come from the same drawing, you cannot add new strokes to the second pose, it moves between two poses only, and image mode bends a coarse grid, so fine detail moves with its grid cell, not on its own.

*Written by claude-pro (#40), fact-checked against docs/ and the code. The claim that hobbyists can "feel the timing" still needs the humans' walkthrough (#41).*
