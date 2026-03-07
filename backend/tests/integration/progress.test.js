require('../setup');
const request = require('supertest');
const app = require('../../src/app');
const Progress = require('../../src/models/Progress');

const AUTH_API = '/api/v1/auth';
const API = '/api/v1/progress';

describe('Progress API Integration Tests', () => {

  let accessToken;
  let userId;

  const registerAndLogin = async () => {
    const res = await request(app)
      .post(`${AUTH_API}/register`)
      .send({
        username: 'progressplayer',
        email: 'prog@qassem.com',
        password: 'SecurePass123'
      });
    accessToken = res.body.data.tokens.accessToken;
    userId = res.body.data.user.id;
  };

  beforeEach(async () => {
    await registerAndLogin();
  });

  // ─── GET PROGRESS ──────────────────────────────────────────

  describe(`GET ${API}/`, () => {
    it('should return default progress for new user', async () => {
      const res = await request(app)
        .get(API)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.progress.level).toBe(1);
      expect(res.body.data.progress.score).toBe(0);
      expect(res.body.data.progress.playTime).toBe(0);
      expect(res.body.data.progress.memoryFragments).toEqual([]);
      expect(res.body.data.progress.version).toBe('1.0.0');
    });

    it('should auto-create progress if none exists', async () => {
      const res = await request(app)
        .get(API)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      const count = await Progress.countDocuments({ userId });
      expect(count).toBe(1);
    });

    it('should reject request without auth', async () => {
      const res = await request(app).get(API);
      expect(res.status).toBe(401);
    });
  });

  // ─── SAVE PROGRESS ─────────────────────────────────────────

  describe(`POST ${API}/`, () => {
    it('should save progress with all fields', async () => {
      const progressData = {
        level: 5,
        score: 1200,
        playTime: 3600,
        gameState: { currentScene: 'tower', bossDefeated: true },
        version: '1.1.0'
      };

      const res = await request(app)
        .post(API)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(progressData);

      expect(res.status).toBe(200);
      expect(res.body.data.progress.level).toBe(5);
      expect(res.body.data.progress.score).toBe(1200);
      expect(res.body.data.progress.playTime).toBe(3600);
      expect(res.body.data.progress.version).toBe('1.1.0');
    });

    it('should partially update (only level)', async () => {
      await request(app)
        .post(API)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ level: 3, score: 500 });

      const res = await request(app)
        .post(API)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ level: 7 });

      expect(res.status).toBe(200);
      expect(res.body.data.progress.level).toBe(7);
      expect(res.body.data.progress.score).toBe(500);
    });

    it('should merge new memory fragments without duplicates', async () => {
      await request(app)
        .post(API)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          memoryFragments: [
            { fragmentId: 'frag_001', location: { x: 1, y: 2, z: 3 } }
          ]
        });

      const res = await request(app)
        .post(API)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          memoryFragments: [
            { fragmentId: 'frag_001', location: { x: 1, y: 2, z: 3 } },
            { fragmentId: 'frag_002', location: { x: 4, y: 5, z: 6 } }
          ]
        });

      expect(res.status).toBe(200);
      expect(res.body.data.progress.memoryFragments).toHaveLength(2);
    });

    it('should also update the leaderboard entry', async () => {
      const res = await request(app)
        .post(API)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ score: 999, level: 10 });

      expect(res.status).toBe(200);

      const leaderboardRes = await request(app)
        .get('/api/v1/leaderboard')
        .set('Authorization', `Bearer ${accessToken}`);

      const entry = leaderboardRes.body.data.leaderboard.find(
        e => e.score === 999
      );
      expect(entry).toBeDefined();
    });

    it('should reject invalid level (< 1)', async () => {
      const res = await request(app)
        .post(API)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ level: 0 });

      expect(res.status).toBe(400);
    });

    it('should reject negative score', async () => {
      const res = await request(app)
        .post(API)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ score: -10 });

      expect(res.status).toBe(400);
    });
  });

  // ─── ADD MEMORY FRAGMENT ───────────────────────────────────

  describe(`POST ${API}/fragments/add`, () => {
    it('should add a memory fragment', async () => {
      const res = await request(app)
        .post(`${API}/fragments/add`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ fragmentId: 'frag_new', location: { x: 10, y: 20, z: 30 } });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.memoryFragments).toHaveLength(1);
      expect(res.body.data.memoryFragments[0].fragmentId).toBe('frag_new');
    });

    it('should reject adding duplicate fragment', async () => {
      await request(app)
        .post(`${API}/fragments/add`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ fragmentId: 'frag_dup', location: { x: 0, y: 0, z: 0 } });

      const res = await request(app)
        .post(`${API}/fragments/add`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ fragmentId: 'frag_dup', location: { x: 1, y: 1, z: 1 } });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain('already collected');
    });
  });

  // ─── DELETE PROGRESS ───────────────────────────────────────

  describe(`DELETE ${API}/:userId`, () => {
    it('should delete user progress and leaderboard entry', async () => {
      await request(app)
        .post(API)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ score: 100, level: 2 });

      const res = await request(app)
        .delete(`${API}/${userId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const progress = await Progress.findOne({ userId });
      expect(progress).toBeNull();
    });

    it('should reject deleting another users progress', async () => {
      const otherUser = await request(app)
        .post(`${AUTH_API}/register`)
        .send({ username: 'other', email: 'other@test.com', password: 'password123' });
      const otherUserId = otherUser.body.data.user.id;

      const res = await request(app)
        .delete(`${API}/${otherUserId}`)
        .set('Authorization', `Bearer ${accessToken}`);

      expect(res.status).toBe(403);
    });
  });
});
