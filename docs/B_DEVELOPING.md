# FrameFlow | B · Developing

## i. Success criteria
| ID | Priority | Pass condition |
|---|---|---|
| S1 | Must | Draw at least three strokes, undo the latest, duplicate A into B and move a point in B without changing A. |
| S2 | Must | Generate 1–48 inbetweens plus both endpoints in order. A 24-inbetween butterfly returns 26 frames within 1 second on a warm local server. |
| S3 | Must | Scrub any frame, play, pause and loop at 12 fps. Changing linear to smooth easing changes the quarter-time position. |
| S4 | Must | A single click loads editable butterfly poses. A new user can load, generate and play them within 60 seconds. |
| S5 | Must | Invalid pairs and out-of-range inputs return a useful 400. A failed generation preserves both drawings and allows retry. |
| S6 | Should | Download a looping 640×480 GIF of the preview that opens offline and includes both endpoints. |
| S7 | Could | Toggle a translucent view of A while editing B. The ghost never appears in export. |
| S8 | Must | Image mode: upload a PNG, JPG or SVG (or load the sample image). A control grid appears over it. Dragging grid points in B and generating animates the image itself between the poses, with the same playback, easing and GIF export as drawings. 24 inbetweens play at 12 fps. The image never leaves the browser. |
| S9 | Must | Motion presets for images: one click applies Sway, Breathe, Wave or Flutter to the control grid (pose B) and generates, so a hobbyist with no animation skill gets a living loop in under 10 s. Presets keep every point inside 640×480 and pass the API validator. |
| S10 | Must | Craft samples: one click loads one of 4 illustrated hobby crafts (woven basket, knitted scarf, watercolour, clay pot) in image mode, each under 50 KB, no external references. |
| S11 | Should | GIF palette fits each animation: exported GIFs of photos and gradients show no visible colour banding (palette built from the frames' own colours, white stays exact). |
| S12 | Should | Learn panel: 3 one-click mini lessons (slow in and out, arcs, squash and stretch). Each loads an example, plays it and explains the principle in at most 2 sentences. |
| S13 | Could | Keep going: the last 12 exported animations appear in a private gallery stored only in this browser (no account), and a daily prompt suggests a hobby-friendly idea. |
| S14 | Should | Move tool: drag a drawing, one stroke or the whole picture, and on release it animates from where it was to where it was dropped (auto Generate). Points stay inside 640×480; ids and point counts never change. |

## ii. Range of ideas
| Idea | Approach / stack | Pros | Cons | Spec fit |
|---|---|---|---|---|
| 1. Pixel crossfade | Blend the two drawings' pixels frame by frame (Canvas only) | Trivial to build, works on any two images | Double outlines, nothing actually moves, easing barely visible | Fails S3 (motion) and the demo |
| 2. Automatic stroke matching | User draws A and B independently. Server pairs strokes and resamples points (nearest centroid + arc-length resampling) | Most flexible: any two drawings | Ambiguous matches, reversed or missing strokes, unpredictable midpoint, hard to test in a hackathon | Risks S2 correctness and S5 (what counts as an invalid pair?) |
| 3. Duplicate-and-edit (chosen) | Draw A, duplicate to B, drag B's points. Server interpolates matched vertices (Node, plain Canvas) | Every vertex has a stable partner. Exact, testable midpoint and easing. Fast | Cannot add or remove strokes in B. Users must learn to edit the copy | Meets S1–S5 directly. S6 and S7 unaffected |

Backend feasibility of idea 3 was confirmed by Codex Pro's route (#5): all limits are enforced at the route, so the core stays a pure function.

## iii. Chosen design
Idea 3. It is the only option where S2 and S3 have exact, automatable pass conditions (the contract example, quarter frame 16 vs 10). It removes the step that A iii shows frustrates beginners in existing tools: manual point correspondence. It is also the least risky to finish by the freeze with four agents working in parallel. Idea 2 is the natural v2 once matched poses are proven. Tell users how to edit B.

## iv. Architecture
```mermaid
flowchart TD
  A[Canvas editor] --> B[Two matching poses]
  F[Butterfly preset] --> B
  B --> C[POST /api/tween]
  C --> D[Validate input]
  D --> E[Interpolate vertices]
  E --> G[Timeline]
  G --> H[Playback]
  G --> I[GIF download]
```
See [contract](contracts/frameflow.md) and [wireframes](wireframes.md). Node 22+ serves plain JS and Canvas. Run npm start, npm test and npm run lint.
