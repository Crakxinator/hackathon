# Wireframes (Criterion B iv): owned by claude-pro

One screen: the **Studio** at `/`, for hobby artists (knitters, weavers, painters, potters). Everything happens on one page so a new user can open a craft and see it move within seconds (S4, S9). Canvas is the contract's fixed 640×480 view, white, dark round 3 px strokes.

## Studio: layout

```
┌───────────────────────────────────────────────────────────────────────────────────┐
│ FrameFlow  Bring your handmade work to life.                                      │
│ [Try a craft ▾] [Upload image] [Sample image] [Load butterfly] [Learn] [My gallery]│
│   (S10)           (S8)            (S8)           (S4)          (S12)     (S13)    │
├────────────────┬──────────────────────────────────────────────────────────────────┤
│ LEARN (S12)    │ daily prompt: "Make a watercolour sky breathe." (S13)            │
│  open on click │                                                                  │
│ MY GALLERY     │                                                                  │
│  open on click │                    canvas 640×480                                │
│ POSE (●A) ( B )│   (image + grid in B, strokes, or a played frame)                │
│ MOTION (S9)    │                                                                  │
│  image only    │                                                                  │
│ [Sway][Breathe]│                                                                  │
│ [Wave][Flutter]├──────────────────────────────────────────────────────────────────┤
│ TOOLS (S1, S7) │ [▶/⏸]  ◀━━━━━━━●━━━━━━━━━━━━━▶  frame 12/50   12 fps · loop (S3)  │
│ TIMING (S2,S3) │ status line + Retry                            [Download GIF] (S6)│
│ [Generate]     │                                                                  │
└────────────────┴──────────────────────────────────────────────────────────────────┘
```
On phones (≤ 760 px) the stage (prompt, canvas, transport) comes first and the panel stacks below it; Show me scrolls the canvas back into view.

## Controls → spec IDs

| Control | Does | Serves |
|---|---|---|
| Pose switch A / B | Chooses which pose the canvas edits. B is disabled until it exists. | S1 |
| Draw | Click-drag adds a stroke (2–256 points, ids `s1`, `s2`…) to A. Only in A before B exists, because B must keep A's strokes and point counts (contract). | S1 |
| Drag | Moves the nearest vertex. Never adds, removes or reorders points. The only edit tool in B. | S1 |
| Undo | Reverts the last stroke or drag in the current pose. | S1 |
| Duplicate A → B | Deep-copies A into B and switches to B. If B already exists, asks before overwriting it. | S1 |
| Ghost A | Shows A at low opacity behind B. Never drawn into frames or the GIF. Built last. | S7 |
| Load butterfly | GET `/seed/butterfly.json`, replaces A, B, count and easing. Asks first if there are unsaved edits. | S4 |
| Inbetweens slider | Integer 1–48, default 24. | S2, S5 |
| Easing | linear or smooth. Default smooth. | S3 |
| Generate | POST `/api/tween` with `{a,b,count,easing}`. | S2 |
| Play / Pause | Ping-pong loop at 12 fps, forward then backward, no repeated endpoints (24 inbetweens = 50 frames per cycle). | S3 |
| Scrubber | Shows any frame of the cycle. Pauses playback. | S3 |
| Download GIF | Encodes the same 50-frame cycle at 640×480 and downloads a looping GIF. | S6 |
| Upload image / Sample image | Opens a PNG, JPG or SVG (≤ 20 MB) in image mode: A = the rest grid, B = a copy to drag. The image never leaves the browser. | S8 |
| Try a craft | Menu: Woven basket, Knitted scarf, Watercolour, Clay pot. Opens `/seed/crafts/<name>.svg` in image mode. | S10 |
| Motion (image mode only) | Sway, Breathe, Wave, Flutter (tooltip = hint). One click sets A to the rest grid and B to the motion, then generates and plays. Undo in B brings back the previous B. | S9 |
| Learn | Opens the Learn panel at the top of the left column: Slow in, slow out / Arcs / Squash and stretch, each with a **Show me** button that uses the open image (or opens its craft), sets Smooth, generates and plays. Text: at most 2 sentences each. | S12 |
| My gallery | Opens a panel of the last 12 exported GIFs (newest first), each with Download and Delete. Stored in IndexedDB in this browser only; nothing is uploaded. | S13 |
| Daily prompt | One hobby-friendly idea above the canvas, the same for everyone on a given day. | S13 |

## States

| State | What the user sees |
|---|---|
| Empty | Canvas hint: "Draw a pose, or press Load butterfly". Generate, Play, scrubber and Download are disabled. |
| A only | Hint: "Duplicate A → B, then drag points in B". Generate is disabled. |
| Ready to generate | A and B exist and match. Generate is enabled. |
| Loading | Generate shows "Generating…" and is disabled (no double submit). Editing stays possible. |
| Stale | Any edit after generating clears the frames, stops playback and shows "Pose changed: Generate again". A response that comes back after an edit is ignored. |
| Playing | Canvas shows the frames. Editing tools are disabled until Pause or a pose switch. |
| Error (400) | Status line shows the server's `error.message`. A and B are kept unchanged. A Retry button sits next to the message. |
| Error (network/5xx) | "Couldn't reach the server. Your drawings are safe." plus Retry. |
| Preset failed | "Couldn't load the butterfly" plus Retry. Current poses are kept. |
| Exporting | Download shows "Encoding…" and is disabled until the file is ready. |
