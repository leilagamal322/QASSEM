# Staging / prod-like validation

Local laptops prove **behavior** under load; reviewers trust **staging** sizing.

## Minimal staging checklist

1. Provision a VM (Ubuntu 22.04 LTS baseline, e.g. 2–4 vCPU / 8GB RAM depending on concurrency goal).
2. Install Docker CE + Compose plugin (`docker compose`).
3. Copy **only sanitized** `.env` (JWT/CORS/hostnames for staging URLs).
4. Clone repo deploy tag/sha onto VM.
5. Run:

```bash
cd backend
docker compose up -d --build
```

6. Optionally enable observability:

```bash
docker compose --profile observe up -d --build
```

7. Smoke test from bastion/host:

```bash
curl -sf http://<staging-ip>:3000/ready
```

8. Run Artillery realistic + capture reports locally **targeting staging URL**:

Edit `config.target` temporarily to `http://<staging-ip>:3000`, or CLI:

```bash
npx artillery run load/artillery-realistic.yml --target http://<staging-ip>:3000 \
  --output load/reports/staging-realistic.json
npx artillery report load/reports/staging-realistic.json --output load/reports/staging-realistic.html
```

Always document **hardware spec + concurrency + timestamps** beside each artefact (`load/reports/*` screenshots).
