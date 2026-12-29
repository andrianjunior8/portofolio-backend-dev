# Portfolio: backend engineer (Go)

A portfolio that proves backend skills instead of describing them: interactive
architecture diagrams, impact metrics, and a live API playground backed by a
real Go service.

```
portofolio/
├─ web/   Next.js 16 (App Router) + Tailwind v4 + motion: the site
└─ api/   Go 1.24, standard library only: the playground API
```

## Run it locally

You need Go 1.24+ and Node 20+.

```bash
# terminal 1: the API on :8080
cd api
go run ./cmd/server

# terminal 2: the site on :3000
cd web
npm install
npm run dev
```

Open http://localhost:3000. The status pill in the nav should say `api online`.
If the API is down, the site still works and the playground shows how to start it.

## Replace the placeholder content

Everything visitors read lives in `web/src/content/`. Components hold no copy.

| File | What it holds |
| --- | --- |
| `profile.ts` | name, tagline, about text, email, GitHub/LinkedIn links, marquee words |
| `projects.ts` | the three case studies, their metrics and architecture diagrams |
| `experience.ts` | work history timeline |
| `stack.ts` | tools grouped by category (`primary: true` gets highlighted) |

Also replace `web/public/Andrian_Junior_Karloys_Ng_Backend_Engineer.pdf` with your real CV.

**The projects, numbers and work history shipped here are invented examples.**
Swap them for your own before publishing.

### Drawing a diagram

Each project has `diagram.nodes` and `diagram.edges`. Node `x`/`y` are box
centres on a 1000×520 canvas; keep to the grid used by the examples
(x = 90 / 290 / 500 / 710 / 910, y = 80 / 260 / 440) and boxes will not
overlap. Phones automatically get the same graph rotated into a vertical flow.
Nodes of kind `service` or `worker` are drawn in the accent colour as
"built in Go". Edges with `async: true` are dashed.

## The API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/healthz` | status, Go version, goroutines, worker pool stats |
| POST | `/v1/ratelimit/hit` | token bucket per IP (10 tokens, 1/sec); 429 + `Retry-After` when empty |
| POST | `/v1/links` | `{"url": "..."}` → short code, 1 hour TTL |
| GET | `/v1/links/{code}` | link metadata and hit count |
| GET | `/l/{code}` | 302 redirect |
| POST | `/v1/jobs` | `{"type": "thumbnail\|email\|report", "steps": 1-20}` → 202 |
| GET | `/v1/jobs/{id}` | job status |
| GET | `/v1/jobs/{id}/events` | Server-Sent Events until the job is done |

Abuse protection: a global per-IP rate limit on every route, 8 KB body limit,
bounded stores and queues (503 when full), URL validation that rejects private
and local hosts, a CORS allowlist, and automatic expiry of all data.

Configuration (environment variables):

| Variable | Default | Notes |
| --- | --- | --- |
| `PORT` | `8080` | |
| `ALLOWED_ORIGINS` | `http://localhost:3000` | comma-separated; requests from other origins get 403 |
| `PUBLIC_BASE_URL` | `http://localhost:$PORT` | used to build short URLs |
| `TRUST_PROXY` | `false` | set `true` behind Fly.io or another proxy to read the client IP |
| `WORKERS` | `4` | job worker goroutines (1–32) |

```bash
cd api
go vet ./...
go test ./...
```

## Deploying

State is kept in memory on purpose, so the API must run as **one long-lived
process**, not as serverless functions.

- **API → Fly.io** (config in `api/fly.toml`, image from `api/Dockerfile`).
  Edit the app name, `ALLOWED_ORIGINS` and `PUBLIC_BASE_URL`, then `fly launch --copy-config`
  and `fly deploy` from `api/`. Railway or Render work too with the same Dockerfile.
- **Site → Vercel.** Set the project root to `web/` and add
  `NEXT_PUBLIC_API_URL=https://<your-api-host>` (see `web/.env.example`).
  It is inlined at build time, so redeploy after changing it.
