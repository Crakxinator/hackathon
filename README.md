# FrameFlow

**Draw once. Bend a copy. Feel the timing.** FrameFlow draws the in-between frames of an animation for you, for line drawings or for any picture.

**▶ Live demo: https://frameflow-6w0t.onrender.com** (free hosting: the first load after a quiet spell can take about 40 s)

## What it does
- **Two poses in, smooth motion out.** Draw a pose (or upload an image), duplicate it, drag points in the copy, and FrameFlow generates up to 48 in-between frames that loop at 12 fps.
- **Timing you can feel.** Switch between *linear* and *smooth* (slow in, slow out) easing and watch the motion change. Scrub any frame.
- **Animate real images.** Drop in a PNG, JPG or SVG. A control grid lets you bend it, and the picture itself comes alive. The image never leaves your browser.
- **Share it.** Export a looping 640×480 GIF that plays anywhere, offline.

## Try it in 60 seconds
1. **Load butterfly** → **Generate**. Wings flap on a loop.
2. Switch **Smooth** / **Linear** → **Generate** to compare the timing.
3. **Sample image** → drag a few grid points in pose **B** → **Generate**. The picture moves.
4. **Download GIF**.

Keyboard: in Drag mode, focus the canvas, press `[` / `]` to pick a point and the arrow keys to move it (Shift moves 10 px).

## Run locally
Needs Node 22 or newer. There are no dependencies to install.
```
npm start        # http://127.0.0.1:3000
npm test         # 53 tests: unit, HTTP contract, spec checks, GIF round trip
npm run lint
```

## How it works
- **One small API.** `POST /api/tween` takes two matching poses (strokes of points), a count (1–48) and an easing, and returns every frame: `a + (b − a)·u`, where `u = t` (linear) or `u = t²(3 − 2t)` (smooth). Invalid input gets a 400 with a message that says how to fix it. Contract: [docs/contracts/frameflow.md](docs/contracts/frameflow.md).
- **No point matching.** Pose B starts as a copy of A, so every point already has its partner. That's the step that makes shape tweening in other tools fiddly.
- **Image mode reuses the same API.** A 9×7 grid over the image is sent as ordinary strokes. The browser warps the picture triangle by triangle (one affine transform each) onto every returned grid.
- **Zero dependencies.** Plain Node and browser JavaScript, including a hand-written GIF encoder (LZW, verified by a pixel round trip). No accounts, keys or paid services.

## Project docs
The design cycle (IB criteria A–D): [need and research](docs/A_INQUIRING.md) · [spec S1–S8 and design](docs/B_DEVELOPING.md) · [plan](docs/C_CREATING.md) · [testing and QA results](docs/D_EVALUATING.md) · [decisions](docs/DECISIONS.md) · [60-second demo script](docs/DEMO.md)

## Built by
A 2-person team with 4 AI agents (Claude and Codex) coordinating through GitHub issues: one lead for design, contracts and review, and builders for backend, frontend and tests. Every pull request was reviewed and independently QA'd.
