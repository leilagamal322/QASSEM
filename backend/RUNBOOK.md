# Runbook — deploy / rollback / failure triage

## Components

| Component | Responsibility |
|-----------|----------------|
| Node `backend` | HTTP API, `/metrics`, health |
| MongoDB `mongodb` | durable state |

## Deploy (Compose, default)

Prerequisites: `.env` with non-default secrets beyond dev template if shared/staging/production.

```bash
cd backend
docker compose pull   # optional if using pinned images elsewhere
docker compose up -d --build
curl -sf http://localhost:3000/ready || exit 1
```

Observe:

- Grafana (with profile `observe`): `http://localhost:3001`
- Prometheus: `http://localhost:9090`
- Alerts: Alertmanager (`http://localhost:9093`) — webhook must point to a real Slack URL

## Deploy (staging / CI parity)

Uses relaxed rate limits plus fixed JWT placeholders for scripted environments only.

```bash
docker compose -f docker-compose.yml -f docker-compose.ci.yml up -d --build
```

## Rollback (Compose)

Assume last working image/tag or previous git commit baked into rebuild.

### Option A — rebuild previous commit

```bash
git checkout <good-commit>
docker compose up -d --build
git checkout -
```

### Option B — keep image registry tag (recommended for real ops)

Maintain `BACKEND_IMAGE=registry/qassem-backend:TAG` workflow; `docker compose` file references `$BACKEND_IMAGE` and rollback edits tag + `compose up`.

> Current repo Dockerfile always builds `:latest`; for production you'd push versioned tags and pin them.

### Option C — data corrupt / bad migration

Snapshot Mongo volumes **before** risky releases; restore volume from backup (`mongodump`/`mongorestore` documented elsewhere).

---

## Incident triage (symptom → action)

| Symptom | Check first | Typical action |
|---------|--------------|----------------|
| `502`/LB errors | Backend container health (`docker compose ps`), `/ready` | inspect logs (`docker compose logs backend -f`), restart |
| Spike in latency | Grafana p95 panel, Prometheus alerts | Mongo CPU/saturation; scale VM; index review |
| `429` spikes | Clients vs `RATE_LIMIT_MAX_REQUESTS` | tune limits intentionally (not blindly in prod) |
| Auth failures spike | JWT secret rotation mismatch | rollback release or unify secrets |

### Debug request path

1. Read **`x-request-id`** header from failing client response JSON `requestId`.
2. Grep Winston logs (`backend/logs/`) / container stdout `request-id`/`requestId`.

### Safe restart

```bash
docker compose restart backend
docker compose exec mongodb mongosh --quiet --eval 'db.adminCommand({ ping: 1 })'
```

Mongo healthy + backend `/ready` 200 ⇒ traffic can resume after LB health passes.
