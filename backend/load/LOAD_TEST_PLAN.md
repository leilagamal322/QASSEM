# Load test plan (demo-ready metrics)

Concrete steps to capture **RPS**, **latency (p95/p99)**, and **error rate** against your current backend.

## Targets (acceptable for coursework / MVP demo — tune for production)

| Signal | Goal (demo baseline) |
|-------|-----------------------|
| Error rate (`4xx` + `5xx` excluding expected auth failures in negative tests) | **< 1%** steady load |
| p95 latency (authenticated write: save progress) | **< 1s** @ steady phase |
| p95 latency (read: leaderboard / health) | **< 500ms** @ steady phase |
| p99 latency | **< 2s** steady (document if exceeded) |

> These are hypotheses until you paste Artillery summaries. Prefer **staging** CPU/RAM comparable to prod when claiming scale.

---

## Prerequisites

1. **Backend + Mongo running** locally or on a VM (`docker compose up --build` from `backend/`).
2. **Relax rate limiting** during load runs (temporary):

   ```env
   # In backend/.env (or export before `npm run dev`)
   RATE_LIMIT_MAX_REQUESTS=100000
   RATE_LIMIT_WINDOW_MS=900000
   ```

   Otherwise Artillery hits `429 Too many requests` and error rate dominates (not reflective of pure app performance).

3. **Optional Prometheus + Grafana** (see README “Observability stack”) — correlates Prometheus latency with Artillery timelines.

---

## Step A — Smoke (sanity)

```powershell
cd backend
npm install
npm run load:report:smoke
```

Writes JSON summary under `load/reports/`. Use console summary + JSON fields for **Median / p95 / p99** and **requests completed / errors**.

---

## Step B — Realistic flows (writes + reads per user)

Registers a **unique** user each iteration, pulls progress, saves progress, hits public leaderboard (`load/artillery-realistic.yml`).

```powershell
cd backend
npm run load:report:realistic
```

Save:

- `load/reports/realistic.json`

Screenshot the Artillery summary table for demos.

---

## Step C — Staging / prod-like host

Repeat Step B **on a Linux VM / cloud staging** with:

- Same compose profile (backend + mongo)
- Fixed machine size documented (vCPU/RAM/disk/network)
- No local IDE / debugger attached

Paste host specs + Artillery headline numbers into `PRODUCTION_READINESS.md` appendix if you adopt this as evidence.

---

## What to cite in slides

From Artillery summary:

1. **RPS**: console `http.request_rate` and total requests over phase duration.
2. **p95 / p99**: console `http.response_time` p95/p99 (or parse JSON output).
3. **Error rate**: HTTP code breakdown (`http.codes.*`) from summary.

Prometheus complements this with **`qassem_backend_http_request_duration_ms_bucket`** histograms scraped from `/metrics`.

---

## Troubleshooting quick hits

| Symptom | Likely fix |
|---------|-------------|
| Many `429` | Raise `RATE_LIMIT_MAX_REQUESTS` temporarily |
| `ECONNRESET`/timeouts under load | Pool size (`Mongo`/Node), Mongo CPU saturation, Docker memory |
| bcrypt CPU pegged | Fewer registrations per sec or staging with more vCPU |

---

## Unreal ↔ backend E2E under load

Run **Artillery realistic** against staging while **one or two packaged game clients** sign in against the same backend and complete a scripted save/load loop manually. Document timings + match `progress`/`leaderboard` documents in Mongo. See `backend/docs/GAME_CLIENT_E2E_AND_LOAD.md`.
