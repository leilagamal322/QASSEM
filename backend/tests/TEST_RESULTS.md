# Qassem Backend — Test Results Report

**Framework**: Jest 30 + Supertest + mongodb-memory-server
**Runtime**: Node.js 18+ | In-memory MongoDB (no external DB required)

## Final Results

```
Test Suites:  11 passed, 11 total
Tests:        136 passed, 136 total
Time:         ~25 seconds
```

**All 136 tests passed successfully.**

---

## 1. Unit Tests — JWT Utility

**File**: `tests/unit/utils/jwt.test.js`
**Module tested**: `src/utils/jwt.js`
**Purpose**: Verifies that JWT access and refresh tokens are generated, signed, and verified correctly.

| # | Test | Result | What it verifies |
|---|------|--------|-----------------|
| 1 | should generate a valid JWT access token | PASSED | Token is a string with 3 dot-separated parts (header.payload.signature) |
| 2 | should include userId in token payload | PASSED | The userId from the payload is embedded inside the token |
| 3 | should set correct issuer and audience | PASSED | Token `iss` = "qassem-backend", `aud` = "qassem-client" |
| 4 | should set an expiration time | PASSED | Token has an `exp` field greater than `iat` (issued-at) |
| 5 | should generate a valid JWT refresh token | PASSED | Refresh token is a valid 3-part JWT string |
| 6 | should have a longer expiry than access token | PASSED | Refresh token lifetime (7d) > access token lifetime (15m) |
| 7 | should verify and decode a valid access token | PASSED | A generated access token can be verified and returns the original userId |
| 8 | should throw on an invalid token | PASSED | A garbage string is rejected with an error |
| 9 | should throw on an expired token | PASSED | A token with `expiresIn: 0s` is immediately rejected |
| 10 | should throw if signed with wrong secret | PASSED | A token signed with a different secret is rejected |
| 11 | should verify and decode a valid refresh token | PASSED | A generated refresh token can be verified and returns the original userId |
| 12 | should throw on an invalid token | PASSED | A garbage refresh token is rejected |
| 13 | should not verify an access token as a refresh token | PASSED | Access and refresh tokens use different secrets and cannot be interchanged |

---

## 2. Unit Tests — User Model

**File**: `tests/unit/models/User.test.js`
**Module tested**: `src/models/User.js`
**Purpose**: Verifies User schema validation, password hashing, comparison, JSON serialization, and defaults.

| # | Test | Result | What it verifies |
|---|------|--------|-----------------|
| 1 | should create a user with valid fields | PASSED | A user with valid username, email, password is saved with correct values and timestamps |
| 2 | should require username | PASSED | Omitting username triggers a validation error |
| 3 | should require email | PASSED | Omitting email triggers a validation error |
| 4 | should require password | PASSED | Omitting password triggers a validation error |
| 5 | should reject username shorter than 3 characters | PASSED | Username "ab" (2 chars) is rejected |
| 6 | should reject username longer than 30 characters | PASSED | Username with 31 characters is rejected |
| 7 | should reject username with special characters | PASSED | Username "user@name!" is rejected (only letters, numbers, underscores allowed) |
| 8 | should reject invalid email format | PASSED | "not-an-email" is rejected by the email regex |
| 9 | should reject password shorter than 8 characters | PASSED | Password "short" (5 chars) is rejected |
| 10 | should enforce unique username | PASSED | Creating two users with the same username throws a duplicate key error |
| 11 | should enforce unique email | PASSED | Creating two users with the same email throws a duplicate key error |
| 12 | should lowercase email before saving | PASSED | "UPPER@CASE.COM" is stored as "upper@case.com" |
| 13 | should hash the password before saving | PASSED | Saved password is a bcrypt hash (starts with "$2"), not the plain text |
| 14 | should not re-hash if password is not modified | PASSED | Changing username and saving does not alter the existing password hash |
| 15 | should return true for correct password | PASSED | `comparePassword("correctPassword")` returns true |
| 16 | should return false for wrong password | PASSED | `comparePassword("wrongPassword")` returns false |
| 17 | should not include password in JSON output | PASSED | `toJSON()` output has no `password` field (security) |
| 18 | should default isActive to true | PASSED | New users are active by default |
| 19 | should not have lastLogin by default | PASSED | `lastLogin` is undefined until the user logs in |

---

## 3. Unit Tests — Progress Model

**File**: `tests/unit/models/Progress.test.js`
**Module tested**: `src/models/Progress.js`
**Purpose**: Verifies Progress schema defaults, validation constraints, memory fragment logic, and score updates.

| # | Test | Result | What it verifies |
|---|------|--------|-----------------|
| 1 | should create progress with default values | PASSED | New progress starts at level 1, score 0, playTime 0, empty fragments, version "1.0.0" |
| 2 | should require userId | PASSED | Progress without a userId is rejected |
| 3 | should enforce minimum level of 1 | PASSED | Level 0 is rejected (minimum is 1) |
| 4 | should enforce minimum score of 0 | PASSED | Score -5 is rejected (no negative scores) |
| 5 | should enforce minimum playTime of 0 | PASSED | PlayTime -100 is rejected |
| 6 | should enforce unique userId (one progress per user) | PASSED | Two progress documents for the same user throw a duplicate key error |
| 7 | should store custom gameState as Mixed type | PASSED | Arbitrary nested objects (scenes, unlocked areas) are stored and retrieved correctly |
| 8 | should store memory fragments with location | PASSED | Fragment with x/y/z coordinates is stored and accessible |
| 9 | should add a new fragment via addMemoryFragment | PASSED | `addMemoryFragment()` returns true and adds the fragment to the array |
| 10 | should reject duplicate fragments | PASSED | Adding the same fragmentId twice returns false and does not duplicate |
| 11 | should set collectedAt timestamp on new fragments | PASSED | Each new fragment has a `collectedAt` Date object |
| 12 | should add points to score | PASSED | `updateScore(50)` on score 100 results in 150 |
| 13 | should subtract points from score | PASSED | `updateScore(-30)` on score 100 results in 70 |
| 14 | should not allow score to go below 0 | PASSED | `updateScore(-50)` on score 10 results in 0, not -40 |
| 15 | should update lastSaved timestamp | PASSED | `updateScore()` also updates the `lastSaved` field |
| 16 | should have index on score for leaderboard queries | PASSED | A database index exists on the score field for fast sorting |

---

## 4. Unit Tests — Leaderboard Model

**File**: `tests/unit/models/Leaderboard.test.js`
**Module tested**: `src/models/Leaderboard.js`
**Purpose**: Verifies leaderboard entry creation/updates, sorted retrieval with pagination, and rank calculation.

| # | Test | Result | What it verifies |
|---|------|--------|-----------------|
| 1 | should create a new leaderboard entry if none exists | PASSED | First call creates entry with correct userId, username, score, level, fragment count |
| 2 | should update an existing entry (upsert) | PASSED | Second call with same userId updates score/level/fragments instead of creating a duplicate |
| 3 | should default username to Anonymous if not provided | PASSED | Missing username defaults to "Anonymous" |
| 4 | should return entries sorted by score descending | PASSED | Scores [700, 500, 300, 200, 100] are returned in that order |
| 5 | should respect limit parameter | PASSED | `getLeaderboard(3, 0)` returns exactly 3 entries |
| 6 | should respect offset parameter | PASSED | `getLeaderboard(2, 2)` skips the first 2 entries |
| 7 | should return total count | PASSED | `total` equals the total number of leaderboard entries in the DB |
| 8 | should correctly calculate hasMore | PASSED | `hasMore` is true when more pages exist, false on the last page |
| 9 | should only return selected fields | PASSED | Response includes username, score, level, memoryFragmentsCount (no internal fields) |
| 10 | should return rank 1 for highest scorer | PASSED | Player with score 300 (highest) gets rank 1 |
| 11 | should return rank 2 for second highest scorer | PASSED | Player with score 200 gets rank 2 |
| 12 | should return rank 3 for lowest scorer | PASSED | Player with score 100 gets rank 3 |
| 13 | should return null for unknown user | PASSED | A non-existent userId returns null (not an error) |

---

## 5. Unit Tests — BlacklistedToken Model

**File**: `tests/unit/models/BlacklistedToken.test.js`
**Module tested**: `src/models/BlacklistedToken.js`
**Purpose**: Verifies BlacklistedToken schema validation, uniqueness constraint, and the `isBlacklisted` static method used for token revocation.

| # | Test | Result | What it verifies |
|---|------|--------|-----------------|
| 1 | should create a blacklisted token with valid data | PASSED | A token entry with token string, userId, and expiresAt is saved correctly |
| 2 | should require token field | PASSED | Omitting token triggers a validation error |
| 3 | should require userId field | PASSED | Omitting userId triggers a validation error |
| 4 | should require expiresAt field | PASSED | Omitting expiresAt triggers a validation error |
| 5 | should enforce unique token constraint | PASSED | Adding the same token string twice throws a duplicate key error |
| 6 | should return true for a blacklisted token | PASSED | `isBlacklisted()` returns true for a token that exists in the collection |
| 7 | should return false for a non-blacklisted token | PASSED | `isBlacklisted()` returns false for a token that does not exist |

---

## 6. Unit Tests — validateRequest Middleware

**File**: `tests/unit/middleware/validateRequest.test.js`
**Module tested**: `src/middleware/validateRequest.js`
**Purpose**: Verifies Joi-based request validation middleware behavior for valid/invalid inputs.

| # | Test | Result | What it verifies |
|---|------|--------|-----------------|
| 1 | should call next() when validation passes | PASSED | Valid input proceeds to the next middleware |
| 2 | should return 400 when validation fails | PASSED | Invalid input returns HTTP 400 with `{ success: false, error: "Validation failed" }` |
| 3 | should return all validation errors (abortEarly: false) | PASSED | Multiple errors are reported at once, not just the first one |
| 4 | should strip unknown fields | PASSED | Extra fields like `hackField` are removed from the request (security) |
| 5 | should include field names in error details | PASSED | Each error object contains the `field` name that failed |
| 6 | should merge body, params, and query for validation | PASSED | Data from all three sources (body, URL params, query string) is validated together |

---

## 7. Unit Tests — errorHandler Middleware

**File**: `tests/unit/middleware/errorHandler.test.js`
**Module tested**: `src/middleware/errorHandler.js`
**Purpose**: Verifies that the global error handler maps different error types to the correct HTTP status codes and response formats.

| # | Test | Result | What it verifies |
|---|------|--------|-----------------|
| 1 | should return 500 for generic errors | PASSED | Unknown errors result in HTTP 500 "Server Error" |
| 2 | should return 404 for Mongoose CastError (bad ObjectId) | PASSED | Invalid MongoDB ObjectId returns 404 "Resource not found" |
| 3 | should return 400 for Mongoose duplicate key error (code 11000) | PASSED | Duplicate key returns 400 with the field name (e.g., "email already exists") |
| 4 | should return 400 for Mongoose ValidationError | PASSED | Schema validation failures return 400 with all error messages joined |
| 5 | should return 401 for JsonWebTokenError | PASSED | Malformed JWT returns 401 "Invalid token" |
| 6 | should return 401 for TokenExpiredError | PASSED | Expired JWT returns 401 "Token expired" |
| 7 | should return 400 for Joi validation errors | PASSED | Joi input validation failures return 400 |
| 8 | should include stack trace in development mode | PASSED | `NODE_ENV=development` includes `stack` in the response for debugging |
| 9 | should NOT include stack trace in production mode | PASSED | `NODE_ENV=production` omits `stack` from the response (security) |

---

## 8. Integration Tests — Auth API

**File**: `tests/integration/auth.test.js`
**Endpoints tested**: `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, `GET /api/v1/auth/profile`
**Purpose**: End-to-end tests for user registration, login, token refresh, logout with token blacklisting, and profile retrieval through the full Express middleware stack with a real in-memory database.

| # | Test | Result | What it verifies |
|---|------|--------|-----------------|
| 1 | should register a new user and return tokens | PASSED | POST /register with valid data returns 201, user object, access token, refresh token, no password leaked |
| 2 | should reject duplicate email | PASSED | Registering with an existing email returns 400 |
| 3 | should reject duplicate username | PASSED | Registering with an existing username returns 400 |
| 4 | should reject missing username | PASSED | Omitting username returns 400 |
| 5 | should reject missing email | PASSED | Omitting email returns 400 |
| 6 | should reject missing password | PASSED | Omitting password returns 400 |
| 7 | should reject short password (< 8 chars) | PASSED | Password "short" returns 400 |
| 8 | should reject invalid email format | PASSED | "not-email" returns 400 |
| 9 | should login with valid credentials | PASSED | POST /login returns 200, tokens, and correct username |
| 10 | should reject wrong password | PASSED | Wrong password returns 401 |
| 11 | should reject non-existent email | PASSED | Unknown email returns 401 |
| 12 | should reject deactivated account | PASSED | Deactivated user (isActive=false) returns 403 |
| 13 | should update lastLogin on successful login | PASSED | After login, user's lastLogin field is populated in the database |
| 14 | should return a new access token with valid refresh token | PASSED | POST /refresh with valid refresh token returns 200 and a new access token |
| 15 | should reject missing refresh token | PASSED | Empty body returns 400 |
| 16 | should reject invalid refresh token | PASSED | Garbage token returns 401 |
| 17 | should return user profile with valid token | PASSED | GET /profile with Bearer token returns 200, user data, no password |
| 18 | should reject request without token | PASSED | No Authorization header returns 401 |
| 19 | should reject request with invalid token | PASSED | Invalid Bearer token returns 401 |
| 20 | should logout successfully and blacklist the refresh token | PASSED | POST /logout with valid refresh token returns 200 and "Logged out successfully" |
| 21 | should reject refresh after logout (token blacklisted) | PASSED | Using a blacklisted refresh token for /refresh returns 401 "Token has been revoked" |
| 22 | should handle double logout gracefully | PASSED | Logging out twice with the same token returns 200 both times (idempotent) |
| 23 | should reject logout without refresh token | PASSED | Empty body returns 400 |
| 24 | should handle logout with invalid token gracefully | PASSED | Malformed token still returns 200 (token is unusable anyway) |

---

## 9. Integration Tests — Progress API

**File**: `tests/integration/progress.test.js`
**Endpoints tested**: `GET /api/v1/progress`, `POST /api/v1/progress`, `POST /api/v1/progress/fragments/add`, `DELETE /api/v1/progress/:userId`
**Purpose**: End-to-end tests for game progress save/load, memory fragment collection, and leaderboard synchronization.

| # | Test | Result | What it verifies |
|---|------|--------|-----------------|
| 1 | should return default progress for new user | PASSED | GET /progress returns level 1, score 0, playTime 0, empty fragments, version "1.0.0" |
| 2 | should auto-create progress if none exists | PASSED | First GET creates a progress document in the database automatically |
| 3 | should reject request without auth | PASSED | No token returns 401 |
| 4 | should save progress with all fields | PASSED | POST with level, score, playTime, gameState, version saves and returns all values correctly |
| 5 | should partially update (only level) | PASSED | Updating only level preserves the previously saved score (partial update works) |
| 6 | should merge new memory fragments without duplicates | PASSED | Sending fragments [frag_001, frag_002] when frag_001 already exists results in 2 total (not 3) |
| 7 | should also update the leaderboard entry | PASSED | After saving progress with score 999, the leaderboard contains an entry with that score |
| 8 | should reject invalid level (< 1) | PASSED | Level 0 is rejected by validation (400) |
| 9 | should reject negative score | PASSED | Score -10 is rejected by validation (400) |
| 10 | should add a memory fragment | PASSED | POST /fragments/add creates a new fragment with correct fragmentId and location |
| 11 | should reject adding duplicate fragment | PASSED | Adding the same fragmentId twice returns 400 "already collected" |
| 12 | should delete user progress and leaderboard entry | PASSED | DELETE removes both progress and leaderboard documents from the database |
| 13 | should reject deleting another user's progress | PASSED | Attempting to delete another user's progress returns 403 (access denied) |

---

## 10. Integration Tests — Leaderboard API

**File**: `tests/integration/leaderboard.test.js`
**Endpoints tested**: `GET /api/v1/leaderboard`, `GET /api/v1/leaderboard/user`, `GET /api/v1/leaderboard/user/:userId`
**Purpose**: End-to-end tests for public leaderboard retrieval, pagination, and per-user rank queries.

| # | Test | Result | What it verifies |
|---|------|--------|-----------------|
| 1 | should return empty leaderboard when no players | PASSED | GET /leaderboard with no data returns empty array, total 0 |
| 2 | should return players sorted by score descending | PASSED | Three players with scores [100, 500, 1000] are returned as [1000, 500, 100] |
| 3 | should respect limit query parameter | PASSED | `?limit=2` returns exactly 2 entries and `hasMore=true` |
| 4 | should respect offset query parameter | PASSED | `?limit=2&offset=2` skips the first 2 and returns the remaining entry |
| 5 | should work without authentication (public endpoint) | PASSED | GET /leaderboard works with no Bearer token (public access) |
| 6 | should reject invalid limit (> 100) | PASSED | `?limit=200` returns 400 (max allowed is 100) |
| 7 | should reject negative offset | PASSED | `?offset=-1` returns 400 |
| 8 | should return own rank | PASSED | Player with score 500 among [1000, 500, 100] gets rank 2 |
| 9 | should reject request without auth | PASSED | GET /leaderboard/user without token returns 401 |
| 10 | should return 404 if user has no leaderboard entry | PASSED | A newly registered user with no progress gets 404 from rank endpoint |
| 11 | should return rank for own userId | PASSED | GET /leaderboard/user/:id returns correct rank and score for the authenticated user |
| 12 | should deny access to another user's rank | PASSED | Querying another user's rank returns 403 (access denied) |

---

## Summary by Module

| Test Suite | File | Tests | Passed | Failed |
|-----------|------|-------|--------|--------|
| JWT Utility | `tests/unit/utils/jwt.test.js` | 13 | 13 | 0 |
| User Model | `tests/unit/models/User.test.js` | 19 | 19 | 0 |
| Progress Model | `tests/unit/models/Progress.test.js` | 16 | 16 | 0 |
| Leaderboard Model | `tests/unit/models/Leaderboard.test.js` | 13 | 13 | 0 |
| BlacklistedToken Model | `tests/unit/models/BlacklistedToken.test.js` | 7 | 7 | 0 |
| validateRequest Middleware | `tests/unit/middleware/validateRequest.test.js` | 6 | 6 | 0 |
| errorHandler Middleware | `tests/unit/middleware/errorHandler.test.js` | 9 | 9 | 0 |
| Auth API (Integration) | `tests/integration/auth.test.js` | 24 | 24 | 0 |
| Progress API (Integration) | `tests/integration/progress.test.js` | 13 | 13 | 0 |
| Leaderboard API (Integration) | `tests/integration/leaderboard.test.js` | 12 | 12 | 0 |
| System Endpoints (Integration) | `tests/integration/system.test.js` | 4 | 4 | 0 |
| **TOTAL** | | **136** | **136** | **0** |

---

## How to Reproduce

```bash
cd backend

# Install dependencies (if not already done)
npm install

# Run all tests
npm test

# Run only unit tests
npm run test:unit

# Run only integration tests
npm run test:integration

# Run with coverage report
npm run test:coverage
```

No external MongoDB instance is needed. All tests use an in-memory MongoDB server that starts and stops automatically.
