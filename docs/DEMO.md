# FrameFlow | 60-second demo script

**Theme:** support artistic hobbies that aren't typically big sources of income.
**Goal:** judges understand who it's for in 10 s, see a craft come alive by 25 s, and leave remembering "made for hobbies that pay in joy, not money".
**Setup before going on stage:** https://frameflow-7dij.onrender.com open in Chrome (opened about 2 minutes early, because a cold start takes about 50 s), zoom 100 %, page freshly loaded. Backup video and GIFs ready in other tabs (see "If something fails").

| Time | Do (exact clicks) | Say |
|---|---|---|
| 0–10 s | Page open on the empty studio | "Sarah weaves baskets on weekends. Nobody pays her for it. She does it because she loves it, and the best part is sharing what she made." |
| 10–25 s | **Try a craft → Woven basket**, then click **Sway** | "FrameFlow brings handmade work to life. Pick a motion and her basket gently sways. No animation skills, no software, no account." |
| 25–35 s | Click **Flutter**, then **Breathe** | "One click each. A knitter, a painter or a potter gets the same thing for their own photo." |
| 35–45 s | **Upload image** (a photo of real handmade work), drag 2 grid points in pose B, **Generate** | "Want more control? Drag the grid and bend it your way. The photo never leaves your computer." |
| 45–52 s | **Download GIF** | "A looping GIF, ready to post or send to friends." |
| 52–58 s | **Learn → Slow in, slow out → Show me** | "And it teaches the craft of motion as you play: why smooth timing looks alive." |
| (optional, if time) | Pick **Move**, drag the picture to one side and let go | "Or just drag it where you want it to go." |
| 58–60 s | Animation looping | "Free, forever. Made for hobbies that pay in joy, not money." |

## Why it matters (for questions)
- **Who it's for:** people whose art isn't their income: knitters, weavers, painters, potters, sketchers. Most creative tools are built and priced for professionals.
- **What it changes:** sharing your work is part of the reward of a hobby that doesn't pay, and a moving loop catches more attention than a still photo. FrameFlow makes that possible with one click, free. (This is our design assumption; we haven't run a user study.)
- **Learn and keep going:** the Learn panel teaches real animation principles (slow in and out, arcs, squash and stretch) in two sentences each. **My gallery** keeps their last 12 GIFs privately in the browser, and a daily prompt above the canvas suggests the next idea, to help people keep making.
- **Different from Adobe Animate or Synfig:** those are professional tools you install and learn. FrameFlow needs no skills: presets do the motion, and pose B is a copy of A, so there are no points to match by hand.
- **Privacy:** only grid points go to the server. Your photo stays in your browser.

## Numbers you can quote (measured)
- Load to playing in about 1 s on the live site. 24 in-betweens computed in under 20 ms on the server.
- Each warped image frame renders in about 0.6 ms. GIF export of the 50-frame loop takes under 1 s.
- 69 automated tests, two rounds of independent QA, and 52/52 API contract checks.

## If something fails
| Failure | Do this |
|---|---|
| Live link down or slow | Run `npm start` on the laptop and use http://127.0.0.1:3000. The demo is identical |
| A button is missing (a feature didn't ship) | Skip that row. Sample image plus dragging grid points still shows a craft coming alive |
| Upload fails | Use **Try a craft** instead. Those images are bundled with the app |
| Anything else | Play the backup video (Desktop\hackathon\demo-backup on the lead's PC, re-recorded after the reframe), then show a GIF |

## Rehearsal checklist
- [ ] A full run from a fresh page load takes under 60 s.
- [ ] Both presenters can run it without notes.
- [ ] Have a real photo of something handmade on the laptop for the upload step (yours, a friend's, or a family member's).
- [ ] Backup video re-recorded with the new story, saved locally.
