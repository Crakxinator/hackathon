# Deploy (Render)

- Live app: https://frameflow-7dij.onrender.com
- Service: `frameflow` (the one live service; the older duplicate `frameflow-6w0t` is suspended), Render web service, free plan, created from the `render.yaml` Blueprint (New > Blueprint > this repo).
- Auto-deploys on every push to `main`.
- Build: `npm install --omit=dev`. Start: `npm start`. Env: `HOST=0.0.0.0`, `NODE_VERSION=22`. Health check: `/`.
- Free plan sleeps when idle: the first request can take about 50 seconds. Open the URL a few minutes before the demo.
- Secrets (see `.env.example`) go in Render > Environment, never in the repo.
- The Render GitHub app is installed on this repo only.
