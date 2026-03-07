require('../setup');
const request = require('supertest');
const app = require('../../src/app');
const User = require('../../src/models/User');

const API = '/api/v1/auth';

describe('Auth API Integration Tests', () => {

  const validUser = {
    username: 'testplayer',
    email: 'player@qassem.com',
    password: 'SecurePass123'
  };

  // ─── REGISTER ──────────────────────────────────────────────

  describe(`POST ${API}/register`, () => {
    it('should register a new user and return tokens', async () => {
      const res = await request(app)
        .post(`${API}/register`)
        .send(validUser);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.username).toBe(validUser.username);
      expect(res.body.data.user.email).toBe(validUser.email);
      expect(res.body.data.user.id).toBeDefined();
      expect(res.body.data.tokens.accessToken).toBeDefined();
      expect(res.body.data.tokens.refreshToken).toBeDefined();
      expect(res.body.data.user.password).toBeUndefined();
    });

    it('should reject duplicate email', async () => {
      await request(app).post(`${API}/register`).send(validUser);
      const res = await request(app)
        .post(`${API}/register`)
        .send({ ...validUser, username: 'different_name' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject duplicate username', async () => {
      await request(app).post(`${API}/register`).send(validUser);
      const res = await request(app)
        .post(`${API}/register`)
        .send({ ...validUser, email: 'other@test.com' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject missing username', async () => {
      const res = await request(app)
        .post(`${API}/register`)
        .send({ email: 'a@b.com', password: 'password123' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject missing email', async () => {
      const res = await request(app)
        .post(`${API}/register`)
        .send({ username: 'abc', password: 'password123' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject missing password', async () => {
      const res = await request(app)
        .post(`${API}/register`)
        .send({ username: 'abc', email: 'a@b.com' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject short password (< 8 chars)', async () => {
      const res = await request(app)
        .post(`${API}/register`)
        .send({ username: 'abc', email: 'a@b.com', password: 'short' });

      expect(res.status).toBe(400);
    });

    it('should reject invalid email format', async () => {
      const res = await request(app)
        .post(`${API}/register`)
        .send({ username: 'abc', email: 'not-email', password: 'password123' });

      expect(res.status).toBe(400);
    });
  });

  // ─── LOGIN ─────────────────────────────────────────────────

  describe(`POST ${API}/login`, () => {
    beforeEach(async () => {
      await request(app).post(`${API}/register`).send(validUser);
    });

    it('should login with valid credentials', async () => {
      const res = await request(app)
        .post(`${API}/login`)
        .send({ email: validUser.email, password: validUser.password });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.tokens.accessToken).toBeDefined();
      expect(res.body.data.tokens.refreshToken).toBeDefined();
      expect(res.body.data.user.username).toBe(validUser.username);
    });

    it('should reject wrong password', async () => {
      const res = await request(app)
        .post(`${API}/login`)
        .send({ email: validUser.email, password: 'WrongPassword' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject non-existent email', async () => {
      const res = await request(app)
        .post(`${API}/login`)
        .send({ email: 'ghost@nowhere.com', password: 'password123' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should reject deactivated account', async () => {
      await User.updateOne({ email: validUser.email }, { isActive: false });
      const res = await request(app)
        .post(`${API}/login`)
        .send({ email: validUser.email, password: validUser.password });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    it('should update lastLogin on successful login', async () => {
      await request(app)
        .post(`${API}/login`)
        .send({ email: validUser.email, password: validUser.password });

      const user = await User.findOne({ email: validUser.email });
      expect(user.lastLogin).toBeDefined();
    });
  });

  // ─── REFRESH TOKEN ─────────────────────────────────────────

  describe(`POST ${API}/refresh`, () => {
    let refreshToken;

    beforeEach(async () => {
      const registerRes = await request(app)
        .post(`${API}/register`)
        .send(validUser);
      refreshToken = registerRes.body.data.tokens.refreshToken;
    });

    it('should return a new access token with valid refresh token', async () => {
      const res = await request(app)
        .post(`${API}/refresh`)
        .send({ refreshToken });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
    });

    it('should reject missing refresh token', async () => {
      const res = await request(app)
        .post(`${API}/refresh`)
        .send({});

      expect(res.status).toBe(400);
    });

    it('should reject invalid refresh token', async () => {
      const res = await request(app)
        .post(`${API}/refresh`)
        .send({ refreshToken: 'invalid.token.here' });

      expect(res.status).toBe(401);
    });
  });

  // ─── PROFILE ───────────────────────────────────────────────

  describe(`GET ${API}/profile`, () => {
    let accessToken;

    beforeEach(async () => {
      const registerRes = await request(app)
        .post(`${API}/register`)
        .send(validUser);
      accessToken = registerRes.body.data.tokens.accessToken;
    });

    it('should return user profile with valid token', async () => {
      const res = await request(app)
        .get(`${API}/profile`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.username).toBe(validUser.username);
      expect(res.body.data.user.email).toBe(validUser.email);
      expect(res.body.data.user.password).toBeUndefined();
    });

    it('should reject request without token', async () => {
      const res = await request(app)
        .get(`${API}/profile`);

      expect(res.status).toBe(401);
    });

    it('should reject request with invalid token', async () => {
      const res = await request(app)
        .get(`${API}/profile`)
        .set('Authorization', 'Bearer invalid.token.here');

      expect(res.status).toBe(401);
    });
  });

  // ─── LOGOUT ──────────────────────────────────────────────

  describe(`POST ${API}/logout`, () => {
    let refreshToken;

    beforeEach(async () => {
      const registerRes = await request(app)
        .post(`${API}/register`)
        .send(validUser);
      refreshToken = registerRes.body.data.tokens.refreshToken;
    });

    it('should logout successfully and blacklist the refresh token', async () => {
      const res = await request(app)
        .post(`${API}/logout`)
        .send({ refreshToken });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Logged out successfully');
    });

    it('should reject refresh after logout (token blacklisted)', async () => {
      await request(app)
        .post(`${API}/logout`)
        .send({ refreshToken });

      const res = await request(app)
        .post(`${API}/refresh`)
        .send({ refreshToken });

      expect(res.status).toBe(401);
      expect(res.body.error).toContain('revoked');
    });

    it('should handle double logout gracefully', async () => {
      await request(app)
        .post(`${API}/logout`)
        .send({ refreshToken });

      const res = await request(app)
        .post(`${API}/logout`)
        .send({ refreshToken });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });

    it('should reject logout without refresh token', async () => {
      const res = await request(app)
        .post(`${API}/logout`)
        .send({});

      expect(res.status).toBe(400);
    });

    it('should handle logout with invalid token gracefully', async () => {
      const res = await request(app)
        .post(`${API}/logout`)
        .send({ refreshToken: 'invalid.token.string' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
