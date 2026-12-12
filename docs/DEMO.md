# FrameFlow | 60-second demo script

**Goal:** judges understand it in 10 s and see the strongest moment (the image coming alive) by 45 s.
**Setup before going on stage:** live link open in Chrome, zoom 100 %, page freshly loaded, sound off. Backup GIF and backup video open in other tabs (see "If something fails").

| Time | Do (exact clicks) | Say |
|---|---|---|
| 0–10 s | Page is open on the empty studio | "Animators draw two key poses, then dozens of in-between drawings. FrameFlow draws the in-betweens for you." |
| 10–20 s | Click **Load butterfly** → **Generate** | "Here are two poses: wings closed and wings open. One click, and the server computes 24 in-betweens." *(It starts looping.)* |
| 20–28 s | Click **Linear** → **Generate**, then **Smooth** → **Generate** | "Timing is everything in animation. Linear feels robotic. Smooth eases in and out, the classic slow in, slow out." |
| 28–45 s | Click **Sample image** (or **Upload image** for your own picture) → drag 2 or 3 grid points in pose B → **Generate** | "And it isn't limited to line art. Drop in any picture, bend the grid, and the image itself comes alive. The picture never leaves your browser." |
| 45–55 s | Click **Download GIF** → open the downloaded file | "Export a looping GIF, ready to share. It works offline." |
| 55–60 s | Back to the studio, animation looping | "Draw once, bend a copy, feel the timing. That's FrameFlow." |

## Why it is different (for questions)
- Existing tools (Adobe Animate shape tweens) make users match points by hand with shape hints, and forum users report those hints misbehaving. We skip matching entirely: pose B is a copy of A, so every point already has its partner (docs/A_INQUIRING.md iii).
- Free, in the browser, no account, nothing to install, under 60 s from opening to a playing animation (S4).
- The image warp is drawn triangle by triangle in the browser with an affine transform per triangle. The server only interpolates points, so one API serves both drawings and images.

## Numbers you can quote (measured)
- 24 in-betweens computed in under 20 ms on the server. The whole load → generate → play flow takes 0.6 s automated.
- Each warped image frame renders in about 0.6 ms. GIF export of the 50-frame loop takes about 0.4 s.
- 45+ automated tests, including black-box tests of the live HTTP API and a GIF pixel round-trip check.

## If something fails
| Failure | Do this |
|---|---|
| Live link down or slow (cold start on the free host) | Open it 2 minutes before you present to wake it up. If it's still down, run `npm start` on the laptop and use http://127.0.0.1:3000. The demo is identical |
| Generate shows an error | Click **Retry**. Your drawings are kept. If it fails again, switch to the local server |
| Image upload fails | Use **Sample image** instead, which is bundled with the app |
| Anything else | Play the backup video (recorded at 09:00 Sunday), then show the exported GIF |

## Rehearsal checklist (QA 1 and QA 2)
- [ ] Time a full run from a fresh page load: under 60 s.
- [ ] Each person can run it without notes.
- [ ] Backup GIF and backup video saved locally on the presenting laptop.
- [ ] Live link warmed up 2 minutes before presenting.
