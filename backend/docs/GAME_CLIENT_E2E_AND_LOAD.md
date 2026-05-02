# Unreal / game client → backend → DB (E2E + load coexistence)

## Should the game/Unreal ship in Docker?

- **Normally no** during development/demo: packaged Windows game binaries + containerized backend/DB keeps iteration fast.
- **CI build agents** compile Unreal on dedicated hardware; seldom worth containerizing the full Editor.
- For load testing, realistic pattern: **heavy traffic from Artillery** + **thin slice of concurrent real clients**.

## Scripted E2E (manual QA script)

Reuse your HTTP blueprint/curl equivalent against staging:

| Step | API | Goal |
|------|-----|------|
| 1 | `POST /api/v1/auth/register` or login | Acquire tokens |
| 2 | `GET /api/v1/progress` | Verify default / restore |
| 3 | `POST /api/v1/progress` with known `gameState`/score | Save unique marker |
| 4 | `GET /api/v1/leaderboard` | Sanity public read |
| 5 | `GET /api/v1/leaderboard/user` | Rank path |

Evidence to capture:

- Screenshots of game UI state + HTTP status codes/logs.
- Optional Mongo query proof (document id/userId pairing).

### Under concurrent load

1. Start **`npm run load:report:realistic`** (or staging Artillery targeting VM).
2. While load runs: run **two** scripted game sessions concurrently.
3. Pass criteria:
   - No auth corruption (tokens still valid mid-run).
   - Saved progress survives (last write wins semantics understood).
   - Error rate documented if conflicts appear.

## Automated Unreal CI (future extension)

Recommended path when ready:

1. Dedicated Windows runner compiling headless/smoke binaries.
2. Launch packaged client with `-ExecCmds` HTTP smoke or plugin-based integration harness.
3. Gate release on scripted exit code + Prometheus error budget.
