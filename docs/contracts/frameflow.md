# FrameFlow v1 | S1–S7

Same origin. Node ESM, browser Canvas, no keys. Coordinates in a fixed 640×480 view, origin top left. GET /seed/butterfly.json returns the request below with actual wing strokes, count 24 and smooth easing. Serve frontend/index.html at /.

## POST /api/tween
Content-Type application/json. Example with one line moving right.

```json
{"a":[{"id":"line","points":[[0,0],[10,10]]}],"b":[{"id":"line","points":[[20,0],[30,10]]}],"count":1,"easing":"linear"}
```

200 application/json
```json
{"frames":[[{"id":"line","points":[[0,0],[10,10]]}],[{"id":"line","points":[[10,0],[20,10]]}],[{"id":"line","points":[[20,0],[30,10]]}]]}
```

- Pose = ordered array of 1–64 strokes. Each id is a unique nonempty string of at most 32 characters. Each points array contains 2–256 finite numeric [x,y] pairs within [0,640] × [0,480]. Both poses must have identical stroke IDs in identical order and matching point counts per stroke. Coordinates may be fractional. Use a uniform dark round 3 px stroke on white.
- count is an integer 1–48, excluding endpoints. easing is linear or smooth. For frame i from 0 to count+1, t = i/(count+1). Use u = t or u = t*t*(3-2*t) respectively. For each coordinate use a+(b-a)*u. Copy exact endpoints. No mutation or rounding.
- Malformed JSON or invalid input → 400 {"error":{"code":"INVALID_INPUT","message":"Explain the fix"}}. Body above 1 MiB → 413 with code TOO_LARGE. Discard unrecognized fields before generating. Never send stack traces.
- backend/core/tween.mjs exports synchronous tween(input) returning {frames} for validated input. No HTTP dependencies.
- backend/routes/tween.mjs exports async handleTween(req,res,generate) using Node IncomingMessage and ServerResponse. It parses, validates with backend/models/tween.mjs, calls the injected synchronous generate(input) and completes the JSON response. Test with an injected stub before core merges. Server handles routing, method and unexpected failures.
- Frontend uses fetch. Duplicate A before modifying B. Drag points without reordering, inserting or deleting in B. Invalidate stale playback on edits, ignore obsolete responses and keep poses on retry. Loop frames forward then backward without repeating endpoints. At 12 fps the default cycle has 50 displayed frames. Use the same sequence for GIF.
- Integration checks run with npm start at http://127.0.0.1:3000. The scaffold returns 503 until both modules exist. Run npm test without a running server. Keep manual browser checks separate.

## Image mode (S8): no API change
- The browser lays a control grid over the image, fitted inside 640×480 (images are scaled down to fit). The grid has 9 columns × 7 rows of points (8×6 cells). Each grid row is one stroke with id r0…r6 and 9 points, so a pose is 7 strokes × 9 points, within the limits above.
- A = the rest grid (the image undistorted). B = a copy of A with points dragged. POST /api/tween exactly as above; each returned frame is a grid.
- frontend/lib/warp.mjs exports makeGrid(x, y, w, h, cols, rows) → pose and drawWarped(ctx, image, box, rest, grid): splits every cell into two triangles and maps the image from the rest grid onto the frame grid with an affine transform per triangle. Rendering is client-side only. The image is never sent to the server.
- Playback, ping-pong, scrubber and GIF export use the same frames, drawn with drawWarped instead of strokes.

## Hobby features (S9–S13): no API change
- frontend/lib/motions.mjs exports MOTIONS (names: sway, breathe, wave, flutter) and applyMotion(rest, name) → a new pose B with the same ids and point counts as rest, every point clamped to 640×480. The studio then POSTs /api/tween as usual.
- Craft samples live in seed/crafts/*.svg and are served at /seed/crafts/<name>.svg.
- frontend/lib/gif.mjs keeps encodeGif(frames, {width, height, delayCs, loop}); only the palette changes (S11).
- The gallery (S13) uses localStorage only. Nothing new is sent to the server.
