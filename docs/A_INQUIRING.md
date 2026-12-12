# FrameFlow | A · Inquiring

## i. Need
**Theme:** support artistic hobbies that aren't typically big sources of income.

Knitters, basket weavers, painters, potters and sketchbook artists make things nobody pays them for. For many, the reward is the joy of making it and of sharing it. When the work goes unseen, or the next step feels too hard to learn alone, the hobby can fade. Most creative tools are built for professionals: paid, complex, and aimed at people who earn from their art. FrameFlow is for the hobbyist: a free way to bring a photo or sketch of your own handmade work to life, share it, learn a little animation craft along the way, and keep making. (This motivation is our design assumption; we test it in the walkthrough, D iv.)

Background, still relevant to the animation part: A hobby animator can draw the two extremes of a butterfly wingbeat yet still need dozens of drawings to see how the motion feels. In studio practice, key animators draw the main poses and inbetweeners draw the frames between them, which is the labour-intensive part ([Inbetweening](https://en.wikipedia.org/wiki/Inbetweening)). Even animating "on twos" at 24 fps means 12 unique drawings per second ([iD Tech](https://www.idtech.com/blog/what-does-animating-on-ones-twos-and-threes-mean)). Timing matters as much as poses: slow in / slow out, one of the 12 principles from *The Illusion of Life* (1981), puts more drawings near the start and end of an action ([12 principles](https://handwiki.org/wiki/Twelve_basic_principles_of_animation)). Our hypothesis: a hobbyist can judge and change that timing without redrawing anything. We test it in the demo walkthrough (D iv).

## ii. Research plan (prioritised)
| # | Question | Why it matters | Source | Finding |
|---|---|---|---|---|
| 1 | Is inbetweening the bottleneck for hobbyists? | Justifies the need (A i) | Secondary: inbetweening and on-twos references above | Yes in principle: inbetweens are most of the drawings. Hobbyist-specific evidence still to collect in the walkthrough |
| 2 | Why do existing shape tweens frustrate beginners? | Shapes our core design choice (B ii) | Adobe Animate docs and forum threads (A iii) | Point correspondence is set by hand with shape hints. Users report hints misbehaving or breaking after restructuring |
| 3 | Does easing visibly change the feel? | S3 is only worth building if users notice | 12 principles, demo test S3 | Slow in / slow out is a core principle. Our S3 check: quarter frame 16 (linear) vs 10 (smooth) |
| 4 | Can a first-time user load, generate and play in 60 s? | S4 and the demo | Timed walkthrough at QA 1 and QA 2 | Pending (D ii) |
| 5 | Does the midpoint ever collapse or reverse? | Visual quality of the core | Core tests + visual check of the butterfly | Duplicate-and-edit guarantees a partner for every vertex. Visual check pending |
| 6 | Does the GIF open offline on the demo machine? | S6 and the backup demo | Manual test after export merges | Pending |

## iii. Existing products
| Product | What it does well | What it does badly (for a hobbyist) | Our gap |
|---|---|---|---|
| [Adobe Animate shape tween](https://helpx.adobe.com/animate/using/shape-tweening.html) | Mature shape interpolation, controllable with shape hints | Correspondence is set by hand with hints on both keyframes. Forum users report hints misbehaving ([1](https://community.adobe.com/t5/animate-discussions/shape-hints-misbehaving/td-p/13282795)) and breaking after restructuring ([2](https://community.adobe.com/t5/animate-discussions/shape-hints-don-t-work-inside-symbols-or-after-repositioning/m-p/15290354)). Paid professional desktop app | Correspondence is automatic: B is a copy of A, so every point already has its partner |
| [Synfig Studio](https://www.synfig.org/) | Free (GPL v3), computes inbetweens from key positions, vector morphing | A full desktop suite to install and learn | Opens in a browser, one task, under 60 s to first playback (S4) |
| [CACANi](https://www.tegakari.net/en/?p=23609) | Dedicated automatic inbetweening of drawn keyframes | Paid and proprietary. Trial limits saving (per a 2022 article, may be outdated) | Free, no account, GIF export (S6) |
| [Cascadeur 2025.1](https://80.lv/articles/cascadeur-2025-1-can-auto-generate-motion-between-poses) | Generates motion between two poses automatically | 3D character animation, trained mainly on locomotion, not 2D drawings | 2D strokes, any subject (a butterfly, not just walking) |

**Gap:** no free, instant browser tool where a beginner draws once, bends a copy and immediately feels the timing. We give up generality (matched poses only) to remove the hardest beginner step, point matching.

## iv. Brief
Build a free browser studio for hobby artists whose craft isn't a big source of income. Photograph or upload your work (a basket, a knit, a painting, a sketch), pick a motion or bend it yourself, and FrameFlow animates it into a looping GIF to share. Built-in mini lessons explain why the motion looks alive, and a private gallery with daily prompts helps you keep going. Free, no account, no install, nothing uploaded except grid points. Line drawings still work for people who sketch.
