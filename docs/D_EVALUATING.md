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

## ii. Independent results
Pending. Codex Pro checks core and UI, a fresh Fable session checks routes and humans time the demo at QA 1 and QA 2. Record ID, pass/partial/fail, evidence and bug issue here.

## iii. Improvements
Prioritize broken demo steps, incorrect interpolation and lost edits. Retest affected criteria.

## iv. Impact
Ask whether the user could change timing without redrawing. Record observed time and feedback before making claims.
