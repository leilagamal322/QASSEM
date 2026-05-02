# Backend Architecture

## Style

Modular monolith:

- One deployable Node.js service
- Logical modular separation by domain (`auth`, `progress`, `leaderboard`)
- MongoDB as persistence layer

## Request lifecycle

1. Incoming request gets `x-request-id` (or uses caller-provided one)
2. Security/transport middleware executes (`helmet`, `cors`, compression)
3. Request metrics timing starts
4. Route validation runs (`Joi` via `validateRequest`)
5. Auth middleware enforces identity where required
6. Controller executes domain logic and persistence operations
7. Response is returned with consistent shape and request id
8. Error middleware maps exceptions to HTTP-safe responses

## Main components

- `src/app.js`: middleware stack, observability endpoints, route registration
- `src/routes/*`: endpoint wiring and middleware composition
- `src/controllers/*`: request orchestration and domain behavior
- `src/models/*`: schema definitions and query helpers
- `src/validators/*`: contract validation
- `src/middleware/*`: auth, validation, errors, request context, metrics
- `src/utils/*`: jwt, logger, metrics, db helper wrappers

## Reliability mechanisms

- DB operation timeout wrapper (`withTimeout`)
- Retry wrapper for transient Mongo errors (`withRetry`)
- Structured logs with request id correlation
- Liveness/readiness endpoints for runtime health checks

## Deployment topology

- Local/prototype production-style run via Docker Compose:
  - `backend` container
  - `mongodb` container

Scale-out path: run multiple stateless backend replicas behind a load balancer, keep Mongo as shared stateful dependency.
