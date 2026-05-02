require('../setup');
const request = require('supertest');
const app = require('../../src/app');
const { registerVerifyAndLogin, AUTH_API } = require('../helpers/authFlow');

const PROGRESS_API = '/api/v1/progress';
const API = '/api/v1/leaderboard';

describe('Leaderboard API Integration Tests', () => {

  const createPlayerWithScore = async (username, email, score, level) => {
    const data = await registerVerifyAndLogin(app, {
      username,
      email,
      password: 'SecurePass123'
    });
    const token = data.tokens.accessToken;
    const id = data.user.id;

    await request(app)
      .post(PROGRESS_API)
      .set('Authorization', `Bearer ${token}`)
      .send({ score, level });

    return { token, id };
  };

  // ─── GET LEADERBOARD ───────────────────────────────────────

  describe(`GET ${API}/`, () => {
    it('should return empty leaderboard when no players', async () => {
      const res = await request(app).get(API);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.leaderboard).toEqual([]);
      expect(res.body.data.pagination.total).toBe(0);
    });

    it('should return players sorted by score descending', async () => {
      await createPlayerWithScore('low_scorer', 'low@test.com', 100, 1);
      await createPlayerWithScore('mid_scorer', 'mid@test.com', 500, 5);
      await createPlayerWithScore('top_scorer', 'top@test.com', 1000, 10);

      const res = await request(app).get(API);

      expect(res.status).toBe(200);
      const scores = res.body.data.leaderboard.map(e => e.score);
      expect(scores).toEqual([1000, 500, 100]);
    });

    it('should respect limit query parameter', async () => {
      await createPlayerWithScore('limit_p1', 'limit_p1@test.com', 100, 1);
      await createPlayerWithScore('limit_p2', 'limit_p2@test.com', 200, 2);
      await createPlayerWithScore('limit_p3', 'limit_p3@test.com', 300, 3);

      const res = await request(app).get(`${API}?limit=2`);

      expect(res.body.data.leaderboard).toHaveLength(2);
      expect(res.body.data.pagination.hasMore).toBe(true);
    });

    it('should respect offset query parameter', async () => {
      await createPlayerWithScore('offset_pa', 'offset_pa@test.com', 300, 3);
      await createPlayerWithScore('offset_pb', 'offset_pb@test.com', 200, 2);
      await createPlayerWithScore('offset_pc', 'offset_pc@test.com', 100, 1);

      const res = await request(app).get(`${API}?limit=2&offset=2`);

      expect(res.body.data.leaderboard).toHaveLength(1);
      expect(res.body.data.leaderboard[0].score).toBe(100);
    });

    it('should work without authentication (public endpoint)', async () => {
      const res = await request(app).get(API);
      expect(res.status).toBe(200);
    });

    it('should reject invalid limit (> 100)', async () => {
      const res = await request(app).get(`${API}?limit=200`);
      expect(res.status).toBe(400);
    });

    it('should reject negative offset', async () => {
      const res = await request(app).get(`${API}?offset=-1`);
      expect(res.status).toBe(400);
    });
  });

  // ─── GET USER RANK ─────────────────────────────────────────

  describe(`GET ${API}/user`, () => {
    it('should return own rank', async () => {
      await createPlayerWithScore('rank_top', 'rtop@t.com', 1000, 10);
      const { token } = await createPlayerWithScore('rank_mid', 'rmid@t.com', 500, 5);
      await createPlayerWithScore('rank_low', 'rlow@t.com', 100, 1);

      const res = await request(app)
        .get(`${API}/user`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.rank).toBe(2);
      expect(res.body.data.score).toBe(500);
    });

    it('should reject request without auth', async () => {
      const res = await request(app).get(`${API}/user`);
      expect(res.status).toBe(401);
    });

    it('should return 404 if user has no leaderboard entry', async () => {
      const data = await registerVerifyAndLogin(app, {
        username: 'newbie',
        email: 'new@test.com',
        password: 'password123'
      });
      const token = data.tokens.accessToken;

      const res = await request(app)
        .get(`${API}/user`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(404);
    });
  });

  // ─── GET SPECIFIC USER RANK ────────────────────────────────

  describe(`GET ${API}/user/:userId`, () => {
    it('should return rank for own userId', async () => {
      const { token, id } = await createPlayerWithScore('specific', 'spec@t.com', 800, 8);

      const res = await request(app)
        .get(`${API}/user/${id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.data.rank).toBeDefined();
      expect(res.body.data.score).toBe(800);
    });

    it('should deny access to another users rank', async () => {
      const { id: otherId } = await createPlayerWithScore('other_r', 'or@t.com', 100, 1);
      const { token } = await createPlayerWithScore('me_r', 'mr@t.com', 200, 2);

      const res = await request(app)
        .get(`${API}/user/${otherId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
    });
  });
});
