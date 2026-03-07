# Qassem Backend — Testing Strategy

## 1. Overview

This document defines the testing approach for the Qassem Backend API, covering test types, tooling, naming conventions, what is tested, and how bugs are tracked.

| Aspect         | Choice                                       |
| -------------- | -------------------------------------------- |
| Framework      | **Jest** (test runner + assertions + mocking) |
| HTTP Testing   | **Supertest** (in-process HTTP requests)      |
| Database       | **mongodb-memory-server** (in-memory MongoDB) |
| CI Environment | Cross-platform via **cross-env**              |

## 2. Test Categories

### 2.1 Unit Tests (`tests/unit/`)

Unit tests verify individual functions, methods, and classes in isolation.

| Module                   | What is tested                                                                |
| ------------------------ | ----------------------------------------------------------------------------- |
| `utils/jwt`              | Token generation, verification, expiry, wrong-secret rejection                |
| `models/User`            | Schema validation, password hashing, comparePassword, toJSON, defaults        |
| `models/Progress`        | Default values, addMemoryFragment, updateScore, duplicate rejection, gameState |
| `models/Leaderboard`     | updateEntry (upsert), getLeaderboard (sort, pagination), getUserRank          |
| `middleware/validateRequest` | Passes valid input, rejects invalid, strips unknowns, merges sources      |
| `middleware/errorHandler` | Maps Mongoose/JWT/Joi errors to correct HTTP status codes                    |

### 2.2 Integration Tests (`tests/integration/`)

Integration tests hit the Express app via Supertest with a real in-memory MongoDB. They verify end-to-end request/response flows.

| Module        | What is tested                                                             |
| ------------- | -------------------------------------------------------------------------- |
| Auth API      | Register, login, token refresh, profile, duplicate rejection, deactivation |
| Progress API  | Get/save/delete progress, fragment merging, leaderboard sync, access control |
| Leaderboard API | Public listing, pagination, user rank, access control                    |

### 2.3 Future: End-to-End Tests

When the Unreal Engine client is ready, E2E tests will simulate the full client → API → DB flow:
- Register from Unreal HTTP client
- Play session → save progress → verify via API
- Load progress after restart

## 3. Test Infrastructure

### 3.1 In-Memory MongoDB

Each test file uses `mongodb-memory-server` to spin up a disposable MongoDB instance. This means:
- **No external MongoDB required** to run tests
- **Full isolation** — each `afterEach` clears all collections
- **Fast** — in-memory, no disk I/O

### 3.2 Environment Variables

Test setup (`tests/setup.js`) configures all required env vars:
- `JWT_SECRET`, `JWT_REFRESH_SECRET` — deterministic test values
- `BCRYPT_ROUNDS = 4` — faster hashing during tests
- `NODE_ENV = test` — disables HTTP logging

## 4. Running Tests

```bash
# Run all tests
npm test

# Unit tests only
npm run test:unit

# Integration tests only
npm run test:integration

# With coverage report
npm run test:coverage

# Watch mode (re-runs on file change)
npm run test:watch
```

## 5. Naming Conventions

- Test files: `<module>.test.js`
- Test descriptions: `describe('<Module>')` → `describe('<method/route>')` → `it('should <expected behavior>')`
- One assertion focus per `it()` block

## 6. Coverage Goals

| Metric     | Target |
| ---------- | ------ |
| Lines      | ≥ 80%  |
| Functions  | ≥ 80%  |
| Branches   | ≥ 70%  |
| Statements | ≥ 80%  |

## 7. Bug Tracking & Issue Handling

All bugs found during testing follow the `BUG_REPORT_TEMPLATE.md` format:
1. **Discover** — Failing test or manual observation
2. **Document** — Create bug report with reproduction steps
3. **Fix** — Implement fix in a branch
4. **Verify** — Add/update test that covers the bug
5. **Close** — Merge after test passes

See `BUG_REPORT_TEMPLATE.md` for the standard reporting format.

## 8. Test Matrix

| Feature            | Unit | Integration | Status  |
| ------------------ | ---- | ----------- | ------- |
| JWT generation     | ✅   | —           | Done    |
| JWT verification   | ✅   | —           | Done    |
| User model         | ✅   | —           | Done    |
| Progress model     | ✅   | —           | Done    |
| Leaderboard model  | ✅   | —           | Done    |
| Validation middleware | ✅ | —           | Done    |
| Error handler      | ✅   | —           | Done    |
| Auth endpoints     | —    | ✅          | Done    |
| Progress endpoints | —    | ✅          | Done    |
| Leaderboard endpoints | — | ✅          | Done    |
| Unreal E2E         | —    | —           | Planned |
