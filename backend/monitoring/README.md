# Monitoring stack (optional compose profile)

Prometheus scrapes **`http://backend:3000/metrics`**, Grafana dashboards plot request rate / 5xx fraction / histogram p95-p99 Alertmanager stubs Slack webhook configuration for demo alerting.

## Start

From `backend/`:

```bash
docker compose --profile observe up -d --build
```

URLs (defaults):

| Service | URL | Notes |
|---------|-----|-------|
| API | http://localhost:3000 |
| Grafana | http://localhost:3001 | `admin` / `admin` (change!) |
| Prometheus | http://localhost:9090 | Rules/alerts |
| Alertmanager | http://localhost:9093 | Edit `monitoring/alertmanager/alertmanager.yml` webhook |

Alerts cover:

- Prometheus cannot scrape backend `/metrics`
- HTTP 5xx ratio > **1%** for 5m
- p95 latency histogram > **2000ms** for 5m

Add Mongo-specific probes later (`mongodb_exporter` + separate dashboard) once you baseline resource usage.

