# Backend load testing



## Commands



```bash

cd backend

npm install



npm run load:smoke          # Lightweight health + leaderboard traffic

npm run load:realistic      # Registers unique users each iteration → progress saves



npm run load:report:smoke

npm run load:report:realistic   # emits JSON under load/reports/

```



Artifacts land in **`load/reports/`** (`*.json`) — intentionally gitignored besides `.gitkeep`.



Before stress runs, temporarily raise **`RATE_LIMIT_MAX_REQUESTS`** (see **`LOAD_TEST_PLAN.md`**); otherwise `/api/*` will return `429` very quickly.



## Files



| File | Purpose |

|------|---------|

| `artillery-smoke.yml` | Public + health endpoints |

| `artillery-realistic.yml` | Client-like writes + leaderboard read |

| `processors/flow.js` | Unique demo users per iteration |

| `LOAD_TEST_PLAN.md` | Full execution guide + SLA targets cited for coursework demos |


