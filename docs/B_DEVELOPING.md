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

## ii–iii. Choice
Independent drawings require finding corresponding strokes and handling missing or reversed strokes. Pixel crossfades risk double outlines. Duplicate-and-edit gives each vertex a stable partner, so the midpoint is testable and predictable (S1–S3). Limit v1 to matched poses. Tell users how to edit B.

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
