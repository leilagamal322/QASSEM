require('../../setup');
const mongoose = require('mongoose');
const Leaderboard = require('../../../src/models/Leaderboard');
const User = require('../../../src/models/User');

describe('Leaderboard Model', () => {

  const createUser = async (username, email) => {
    return User.create({ username, email, password: 'password123' });
  };

  describe('updateEntry', () => {
    it('should create a new leaderboard entry if none exists', async () => {
      const user = await createUser('leader1', 'leader1@test.com');
      const entry = await Leaderboard.updateEntry(user._id, {
        username: 'leader1',
        score: 500,
        level: 3,
        memoryFragments: [{ fragmentId: 'f1' }, { fragmentId: 'f2' }]
      });

      expect(entry.userId.toString()).toBe(user._id.toString());
      expect(entry.username).toBe('leader1');
      expect(entry.score).toBe(500);
      expect(entry.level).toBe(3);
      expect(entry.memoryFragmentsCount).toBe(2);
    });

    it('should update an existing entry (upsert)', async () => {
      const user = await createUser('leader2', 'leader2@test.com');
      await Leaderboard.updateEntry(user._id, {
        username: 'leader2', score: 100, level: 1, memoryFragments: []
      });
      const updated = await Leaderboard.updateEntry(user._id, {
        username: 'leader2', score: 999, level: 5, memoryFragments: [{ id: 'f1' }]
      });

      expect(updated.score).toBe(999);
      expect(updated.level).toBe(5);
      expect(updated.memoryFragmentsCount).toBe(1);
    });

    it('should default username to Anonymous if not provided', async () => {
      const user = await createUser('anon_user', 'anon@test.com');
      const entry = await Leaderboard.updateEntry(user._id, {
        score: 50, level: 1, memoryFragments: []
      });
      expect(entry.username).toBe('Anonymous');
    });
  });

  describe('getLeaderboard', () => {
    beforeEach(async () => {
      const users = await Promise.all([
        createUser('player_a', 'a@t.com'),
        createUser('player_b', 'b@t.com'),
        createUser('player_c', 'c@t.com'),
        createUser('player_d', 'd@t.com'),
        createUser('player_e', 'e@t.com'),
      ]);

      await Promise.all([
        Leaderboard.updateEntry(users[0]._id, { username: 'player_a', score: 300, level: 3, memoryFragments: [] }),
        Leaderboard.updateEntry(users[1]._id, { username: 'player_b', score: 500, level: 5, memoryFragments: [] }),
        Leaderboard.updateEntry(users[2]._id, { username: 'player_c', score: 100, level: 1, memoryFragments: [] }),
        Leaderboard.updateEntry(users[3]._id, { username: 'player_d', score: 700, level: 7, memoryFragments: [] }),
        Leaderboard.updateEntry(users[4]._id, { username: 'player_e', score: 200, level: 2, memoryFragments: [] }),
      ]);
    });

    it('should return entries sorted by score descending', async () => {
      const result = await Leaderboard.getLeaderboard(10, 0);
      expect(result.entries[0].score).toBe(700);
      expect(result.entries[1].score).toBe(500);
      expect(result.entries[2].score).toBe(300);
    });

    it('should respect limit parameter', async () => {
      const result = await Leaderboard.getLeaderboard(3, 0);
      expect(result.entries).toHaveLength(3);
      expect(result.limit).toBe(3);
    });

    it('should respect offset parameter', async () => {
      const result = await Leaderboard.getLeaderboard(2, 2);
      expect(result.entries).toHaveLength(2);
      expect(result.offset).toBe(2);
    });

    it('should return total count', async () => {
      const result = await Leaderboard.getLeaderboard(10, 0);
      expect(result.total).toBe(5);
    });

    it('should correctly calculate hasMore', async () => {
      const page1 = await Leaderboard.getLeaderboard(3, 0);
      expect(page1.hasMore).toBe(true);

      const page2 = await Leaderboard.getLeaderboard(3, 3);
      expect(page2.hasMore).toBe(false);
    });

    it('should only return selected fields', async () => {
      const result = await Leaderboard.getLeaderboard(1, 0);
      const entry = result.entries[0];
      expect(entry.username).toBeDefined();
      expect(entry.score).toBeDefined();
      expect(entry.level).toBeDefined();
      expect(entry.memoryFragmentsCount).toBeDefined();
    });
  });

  describe('getUserRank', () => {
    let users;

    beforeEach(async () => {
      users = await Promise.all([
        createUser('rank_a', 'ra@t.com'),
        createUser('rank_b', 'rb@t.com'),
        createUser('rank_c', 'rc@t.com'),
      ]);

      await Leaderboard.updateEntry(users[0]._id, { username: 'rank_a', score: 100, level: 1, memoryFragments: [] });
      await Leaderboard.updateEntry(users[1]._id, { username: 'rank_b', score: 300, level: 3, memoryFragments: [] });
      await Leaderboard.updateEntry(users[2]._id, { username: 'rank_c', score: 200, level: 2, memoryFragments: [] });
    });

    it('should return rank 1 for highest scorer', async () => {
      const result = await Leaderboard.getUserRank(users[1]._id);
      expect(result.rank).toBe(1);
      expect(result.score).toBe(300);
    });

    it('should return rank 2 for second highest scorer', async () => {
      const result = await Leaderboard.getUserRank(users[2]._id);
      expect(result.rank).toBe(2);
    });

    it('should return rank 3 for lowest scorer', async () => {
      const result = await Leaderboard.getUserRank(users[0]._id);
      expect(result.rank).toBe(3);
    });

    it('should return null for unknown user', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const result = await Leaderboard.getUserRank(fakeId);
      expect(result).toBeNull();
    });
  });
});
