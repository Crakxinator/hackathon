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
