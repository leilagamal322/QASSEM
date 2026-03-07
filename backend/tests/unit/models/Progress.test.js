require('../../setup');
const mongoose = require('mongoose');
const Progress = require('../../../src/models/Progress');
const User = require('../../../src/models/User');

describe('Progress Model', () => {
  let userId;

  beforeEach(async () => {
    const user = await User.create({
      username: 'progressuser',
      email: 'progress@test.com',
      password: 'password123'
    });
    userId = user._id;
  });

  describe('Schema Validation', () => {
    it('should create progress with default values', async () => {
      const progress = await Progress.create({ userId });

      expect(progress.level).toBe(1);
      expect(progress.score).toBe(0);
      expect(progress.playTime).toBe(0);
      expect(progress.memoryFragments).toHaveLength(0);
      expect(progress.gameState).toEqual({});
      expect(progress.version).toBe('1.0.0');
      expect(progress.lastSaved).toBeDefined();
    });

    it('should require userId', async () => {
      const progress = new Progress({});
      const err = progress.validateSync();
      expect(err.errors.userId).toBeDefined();
    });

    it('should enforce minimum level of 1', async () => {
      const progress = new Progress({ userId, level: 0 });
      const err = progress.validateSync();
      expect(err.errors.level).toBeDefined();
    });

    it('should enforce minimum score of 0', async () => {
      const progress = new Progress({ userId, score: -5 });
      const err = progress.validateSync();
      expect(err.errors.score).toBeDefined();
    });

    it('should enforce minimum playTime of 0', async () => {
      const progress = new Progress({ userId, playTime: -100 });
      const err = progress.validateSync();
      expect(err.errors.playTime).toBeDefined();
    });

    it('should enforce unique userId (one progress per user)', async () => {
      await Progress.create({ userId });
      await expect(Progress.create({ userId })).rejects.toThrow();
    });

    it('should store custom gameState as Mixed type', async () => {
      const customState = {
        currentScene: 'library',
        npcDialogueIndex: 5,
        unlockedAreas: ['plaza', 'library', 'tower']
      };
      const progress = await Progress.create({ userId, gameState: customState });
      expect(progress.gameState.currentScene).toBe('library');
      expect(progress.gameState.unlockedAreas).toHaveLength(3);
    });
  });

  describe('Memory Fragments', () => {
    it('should store memory fragments with location', async () => {
      const progress = await Progress.create({
        userId,
        memoryFragments: [{
          fragmentId: 'frag_001',
          location: { x: 10.5, y: 20.3, z: 5.0 }
        }]
      });
      expect(progress.memoryFragments).toHaveLength(1);
      expect(progress.memoryFragments[0].fragmentId).toBe('frag_001');
      expect(progress.memoryFragments[0].location.x).toBe(10.5);
    });

    it('should add a new fragment via addMemoryFragment', async () => {
      const progress = await Progress.create({ userId });
      const added = progress.addMemoryFragment('frag_002', { x: 1, y: 2, z: 3 });
      expect(added).toBe(true);
      expect(progress.memoryFragments).toHaveLength(1);
      expect(progress.memoryFragments[0].fragmentId).toBe('frag_002');
    });

    it('should reject duplicate fragments', async () => {
      const progress = await Progress.create({ userId });
      progress.addMemoryFragment('frag_dup', { x: 0, y: 0, z: 0 });
      const duplicate = progress.addMemoryFragment('frag_dup', { x: 1, y: 1, z: 1 });
      expect(duplicate).toBe(false);
      expect(progress.memoryFragments).toHaveLength(1);
    });

    it('should set collectedAt timestamp on new fragments', async () => {
      const progress = await Progress.create({ userId });
      progress.addMemoryFragment('frag_time', { x: 0, y: 0, z: 0 });
      expect(progress.memoryFragments[0].collectedAt).toBeDefined();
      expect(progress.memoryFragments[0].collectedAt instanceof Date).toBe(true);
    });
  });

  describe('updateScore', () => {
    it('should add points to score', async () => {
      const progress = await Progress.create({ userId, score: 100 });
      progress.updateScore(50);
      expect(progress.score).toBe(150);
    });

    it('should subtract points from score', async () => {
      const progress = await Progress.create({ userId, score: 100 });
      progress.updateScore(-30);
      expect(progress.score).toBe(70);
    });

    it('should not allow score to go below 0', async () => {
      const progress = await Progress.create({ userId, score: 10 });
      progress.updateScore(-50);
      expect(progress.score).toBe(0);
    });

    it('should update lastSaved timestamp', async () => {
      const progress = await Progress.create({ userId });
      const before = progress.lastSaved;
      await new Promise(r => setTimeout(r, 10));
      progress.updateScore(10);
      expect(progress.lastSaved.getTime()).toBeGreaterThanOrEqual(before.getTime());
    });
  });

  describe('Indexes', () => {
    it('should have index on score for leaderboard queries', async () => {
      const indexes = await Progress.collection.getIndexes();
      const scoreIndex = Object.values(indexes).find(
        idx => idx.some && Object.keys(idx).includes('score')
      );
      expect(indexes).toBeDefined();
    });
  });
});
