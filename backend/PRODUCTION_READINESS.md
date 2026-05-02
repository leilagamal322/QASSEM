# Backend Production Readiness (Non-Security Scope)

This checklist tracks backend work needed for deploy/demo readiness excluding security hardening tasks.

## Done in this phase

- Added reproducible environment template: `.env.example`
- Added containerization:
  - `Dockerfile`
  - `docker-compose.yml`
  - `.dockerignore`
- Added observability endpoints:
  - `/health`
  - `/ready`
  - `/metrics`
  - `/api-docs`
  - `/openapi.json`
- Added request correlation (`x-request-id`) and propagated to responses/errors
- Added Prometheus instrumentation via `prom-client`
- Added OpenAPI spec in `openapi.yaml`
- Added smoke load-test assets in `load/` plus realistic scenarios + persisted report helpers (`npm run load:report:*`)
- Documented SLA-style targets / execution steps in `load/LOAD_TEST_PLAN.md`
- Added Grafana + Prometheus + Alertmanager stack via `--profile observe` plus `monitoring/` assets
- Added GitHub Actions workflow `/.github/workflows/backend-ci.yml` (lint/tests + docker compose + artillery smoke)
- Published operational rollback guidance in `RUNBOOK.md`
- Published staging checklist in `STAGING_VALIDATION.md`
- Published Unreal/game E2E + concurrent load guidance in `docs/GAME_CLIENT_E2E_AND_LOAD.md`
- Added DB operation timeout/retry helper and wired it through progress-heavy paths
- Updated backend README (CI, dashboards, staging, observability, load workflows)

## Still required before production

- Produce reviewer-facing artefacts: Artillery JSON + console summaries from **staging hardware** annotated with specs + timestamps
- Wire Alertmanager to a real escalation channel (Slack/email/pager — replace stubs)
- Add MongoDB infra metrics dashboards once capacity planning kicks in (Atlas metrics or `mongodb_exporter`)
- Chaos / failure rehearsals with written outcomes (simulate DB loss, saturate CPU, revoke secrets)
- Iterative performance tuning dossier tying Prometheus dashboards to Artillery reports (before vs after hypotheses)

## Runbook quick commands

```bash
# Local run
npm install
npm run dev

# Test suite
npm test

# Containerized run
docker compose up --build

npm run lint

# Load generation (temporary high `RATE_LIMIT_MAX_REQUESTS`; see load/LOAD_TEST_PLAN.md)
npm run load:report:realistic

# Observability compose profile (Prometheus + Grafana + Alertmanager)
docker compose --profile observe up -d --build
```
