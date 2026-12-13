# FrameFlow: submission text

Copy the sections you need into the submission form.

## Name
FrameFlow

## Tagline (one line)
Bring your handmade work to life: a free studio where hobby artists turn a photo or sketch of what they made into a looping animation, and learn the basics of animation along the way.

## Who it is for
Hobby artists (knitters, weavers, painters, potters, sketchers) whose art pays in joy, not money. They don't need professional animation software; they want to show their work off and have fun learning how motion works. One-click motions get them a result immediately; dragging, poses A–D and the Learn lessons are there when they want to go further.

## Links
- Live app: https://frameflow-7dij.onrender.com (free hosting: the first load after a quiet spell can take about 50 s)
- Code: https://github.com/Crakxinator/hackathon

## Inspiration
Knitting, basket weaving, painting, pottery and sketching are rarely a source of income. People do them for the joy of making and for the pleasure of sharing what they made. Yet most creative software is built and priced for professionals, and a still photo of a finished basket rarely gets the attention it deserves. We wanted something that supports the hobbyist: free, instant, and fun enough to make you want to keep making.

## What it does
- **Bring a craft to life in one click.** Upload a photo of your work, or try the built-in woven basket, knitted scarf, watercolour or clay pot, then pick **Sway**, **Breathe**, **Wave** or **Flutter**.
- **Move it.** Drag your drawing (or one part of it) and let go: it glides there on a loop.
- **Tell a short story.** Add up to four poses (A, B, C, D) and they play in one loop, with the previous pose shown faintly while you edit.
- **Bend it your way.** Drag points on a grid over the picture for your own motion. Choose smooth or linear timing and up to 48 in-between frames.
- **Share it.** Download a looping GIF that plays anywhere, offline.
- **Learn as you play.** Three 10-second lessons (slow in and out, arcs, squash and stretch) show why motion looks alive.
- **Keep going.** A private gallery keeps your last 12 GIFs in your browser, and a daily prompt suggests the next idea.
- **Sketch too.** Draw a line drawing, bend a copy, and FrameFlow draws the in-betweens.
- **Free and private.** No account, no install. Your photo never leaves your browser.

## How we built it
- **One small API.** `POST /api/tween` takes two matching poses (strokes of points), a frame count and an easing, and returns every in-between frame (linear or smoothstep). Invalid input gets a clear 400 message.
- **Images reuse the same API.** A 9×7 grid over the picture is sent as ordinary strokes, so the server only ever sees points. The browser warps the image triangle by triangle onto each returned grid.
- **No point matching.** The second pose starts as a copy of the first, so every point already has its partner. That step is what makes shape tweening fiddly in professional tools.
- **Zero dependencies.** Plain Node and browser JavaScript, including a hand-written GIF encoder with an adaptive palette.
- **Team.** Two people coordinating four AI coding agents (Claude and Codex) through GitHub issues. A lead agent wrote the contracts and reviewed every pull request, builders took backend, frontend and tests, and independent agents did QA on code they didn't write.

## Challenges
- **Seams in exported GIFs:** thin lines between the warped triangles, visible only in GIF export. QA caught it, and we fixed it with a 1-pixel edge overlap, verified pixel by pixel.
- **Colour banding** in GIFs of photos and gradients. We replaced the fixed 256-colour palette with one learned from the animation's own colours.
- **Changing direction mid-hackathon.** We started as an animation tool and refocused on the real brief, supporting hobby artists. The core engine stayed; the purpose and features changed.

## Accomplishments
- 14 measurable specs, all met. 69 automated tests, two rounds of independent QA, and 52/52 API contract checks against the live server.
- A full demo runs in about 50 seconds, from opening the page to sharing a GIF.

## What we learned
Hobbyists don't need more power; they need fewer steps between "I made something" and "look at it move". Designing out the hard step, matching points, mattered more than any single feature.

## What's next
- Talk to real crafters, and test whether sharing a moving version of their work keeps them making.
- Matching two independent drawings, so the second pose can be redrawn rather than bent.
- More motions, and short video export.

## Built with
JavaScript, Node.js, HTML Canvas, Render, GitHub; Claude and Codex as AI pair programmers.
