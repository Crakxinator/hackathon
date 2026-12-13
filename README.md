# FrameFlow

**Bring your handmade work to life.** A free studio for hobby artists (knitters, basket weavers, painters, potters, sketchers) whose art pays in joy, not money. Turn a photo of what you made into a living, shareable loop in one click.

**▶ Live: https://frameflow-7dij.onrender.com** (free hosting: the first load after a quiet spell can take about 50 s)

## Why
Hobby crafts aren't usually a big source of income, so people do them for the love of making and for sharing the result. Most creative software is built and priced for professionals. FrameFlow gives hobbyists something fun and free: show off your work in motion, learn a little animation craft, and keep making.

## What it does
- **One-click motion for your craft.** Upload a photo (or try a woven basket, a knitted scarf, a watercolour or a clay pot) and pick **Sway**, **Breathe**, **Wave** or **Flutter**.
- **Up to four poses.** Add C and D for a longer movement; the previous pose shows faintly while you edit.
- **Drag it somewhere.** Pick **Move**, drag your drawing (or one stroke) and let go: it glides there on a loop.
- **Bend it your way.** Drag a grid over the picture to make your own motion. *Smooth* or *linear* timing, up to 48 in-between frames, a 12 fps loop.
- **Share it.** Download a looping GIF that plays anywhere, offline.
- **Learn as you play.** Three mini lessons (slow in and out, arcs, squash and stretch) show why motion looks alive.
- **Keep going.** A private gallery keeps your last 12 GIFs in this browser, and a daily prompt suggests something new to animate.
- **Sketch too.** Draw a line drawing, bend a copy, and FrameFlow draws the in-betweens.
- **Free and private.** No account, no install. Your photo never leaves your browser; only grid points go to the server.

## Try it in 60 seconds
1. **Try a craft → Woven basket**, then click **Sway**. It moves.
2. Try **Flutter** and **Breathe**.
3. **Upload image** with your own handmade work, drag a few grid points in pose **B**, then **Generate**.
4. **Download GIF**.
5. **Learn → Slow in, slow out → Show me**.

## Run locally
Needs Node 22 or newer. There are no dependencies to install.
```
npm start        # http://127.0.0.1:3000
npm test         # unit, HTTP contract, spec checks, GIF round trip
npm run lint
```

## How it works
- **One small API.** `POST /api/tween` takes two matching poses (strokes of points), a count (1–48) and an easing, and returns every frame: `a + (b − a)·u`, where `u = t` (linear) or `u = t²(3 − 2t)` (smooth). Contract: [docs/contracts/frameflow.md](docs/contracts/frameflow.md).
- **Images reuse it.** A 9×7 grid over the picture is sent as ordinary strokes, and motion presets just compute pose B for that grid. The browser warps the image triangle by triangle onto every returned grid.
- **No point matching.** Pose B starts as a copy of A, so every point already has its partner, which is the fiddly step in professional shape-tweening tools.
- **Zero dependencies.** Plain Node and browser JavaScript, including a hand-written GIF encoder verified by a pixel round trip. No accounts, keys or paid services.

## Project docs
Design cycle (IB criteria A–D): [need and research](docs/A_INQUIRING.md) · [specs S1–S14 and design](docs/B_DEVELOPING.md) · [plan](docs/C_CREATING.md) · [testing and QA](docs/D_EVALUATING.md) · [decisions](docs/DECISIONS.md) · [demo script](docs/DEMO.md)

## Built by
A 2-person team with 4 AI agents (Claude and Codex) coordinating through GitHub issues: a lead for design, contracts and review, and builders for backend, frontend and tests. Every pull request was reviewed and independently QA'd.
