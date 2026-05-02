# Qassem Backend API

Development-ready Node.js backend for Qassem game.

## Architecture Overview

- **Framework**: Express.js
- **Database**: MongoDB (with Mongoose ODM)
- **Authentication**: JWT tokens with refresh tokens
- **Validation**: Joi schema validation
- **Security**: Helmet, CORS, rate limiting
- **Logging**: Winston logger

## Project Structure

```
backend/
├── src/
│   ├── config/          # Configuration files
│   ├── controllers/     # Route controllers
│   ├── middleware/      # Custom middleware
│   ├── models/          # Database models
│   ├── routes/          # API routes
│   ├── services/        # Business logic
│   ├── utils/           # Utility functions
│   ├── validators/      # Request validation schemas
│   └── app.js           # Express app setup
├── .env.example         # Environment variables template
└── server.js            # Entry point
```

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register (sends verification email; JWTs after verify + login)
- `GET|POST /api/v1/auth/verify-email` - Confirm email (`?token=` or JSON `{ token }`)
- `POST /api/v1/auth/resend-verification` - Resend verification email (`{ email }`)
- `POST /api/v1/auth/google` - Sign in with Google (`{ idToken }` from client)
- `POST /api/v1/auth/login` - Login user
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - Logout user

### Progress
- `GET /api/v1/progress/:userId` - Get user progress
- `POST /api/v1/progress/:userId` - Save user progress
- `DELETE /api/v1/progress/:userId` - Delete user progress

### Leaderboard
- `GET /api/v1/leaderboard` - Get leaderboard (paginated)
- `GET /api/v1/leaderboard/user/:userId` - Get user's rank

## Security Features

- JWT authentication with refresh tokens
- Password hashing with bcrypt
- Rate limiting per IP
- Input validation and sanitization
- CORS configuration
- Helmet security headers
- Environment variable management

## Getting Started

1. Install dependencies: `npm install`
2. Copy `.env.example` to `.env` and configure
3. Start development server: `npm run dev`

## One-command local deployment (Docker)

1. Copy `.env.example` to `.env`
2. Run: `docker compose up --build`
3. API is available at `http://localhost:3000`

Optional **Prometheus + Grafana + Alertmanager** (latency / errors / throughput + alert rules):

```bash
docker compose --profile observe up -d --build
```

Details: [`monitoring/README.md`](monitoring/README.md).

## Observability endpoints

- `GET /health` - liveness
- `GET /ready` - readiness (includes DB state)
- `GET /metrics` - Prometheus metrics
- `GET /api-docs` - Swagger UI
- `GET /openapi.json` - OpenAPI JSON

## API Documentation

The OpenAPI source file is `openapi.yaml`.
Architecture notes are in `ARCHITECTURE.md`.
Readiness tracker is in `PRODUCTION_READINESS.md`.
Operational runbook: [`RUNBOOK.md`](RUNBOOK.md).
Staging checklist: [`STAGING_VALIDATION.md`](STAGING_VALIDATION.md).
Unreal/game E2E + concurrent load playbook: [`docs/GAME_CLIENT_E2E_AND_LOAD.md`](docs/GAME_CLIENT_E2E_AND_LOAD.md).

## Load testing

**Step-by-step + target SLA table:** [`load/LOAD_TEST_PLAN.md`](load/LOAD_TEST_PLAN.md)

```bash
# Smoke throughput (hits /health, /ready, public leaderboard)
npm run load:smoke

# Realistic “player” scenarios (unique register → progress → save → leaderboard)
npm run load:realistic

# Persist JSON reports under load/reports/
npm run load:report:smoke
npm run load:report:realistic
```

> Temporarily relax `RATE_LIMIT_MAX_REQUESTS` during load generation so `429`s do not dominate error rates (explained in the load-test plan).

## CI

GitHub Actions workflow: `../.github/workflows/backend-ci.yml` (lint → unit/integration tests → Docker build → artillery smoke targeting live compose stack).
