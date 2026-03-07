require('../../setup');
const mongoose = require('mongoose');
const BlacklistedToken = require('../../../src/models/BlacklistedToken');

describe('BlacklistedToken Model', () => {
  const sampleToken = {
    token: 'eyJhbGciOiJIUzI1NiJ9.sample.token',
    userId: new mongoose.Types.ObjectId(),
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
  };

  describe('Schema validation', () => {
    it('should create a blacklisted token with valid data', async () => {
      const entry = await BlacklistedToken.create(sampleToken);
      expect(entry.token).toBe(sampleToken.token);
      expect(entry.userId.toString()).toBe(sampleToken.userId.toString());
      expect(entry.expiresAt).toBeDefined();
    });

    it('should require token field', async () => {
      await expect(
        BlacklistedToken.create({ userId: sampleToken.userId, expiresAt: sampleToken.expiresAt })
      ).rejects.toThrow();
    });

    it('should require userId field', async () => {
      await expect(
        BlacklistedToken.create({ token: 'some.token', expiresAt: sampleToken.expiresAt })
      ).rejects.toThrow();
    });

    it('should require expiresAt field', async () => {
      await expect(
        BlacklistedToken.create({ token: 'some.token', userId: sampleToken.userId })
      ).rejects.toThrow();
    });

    it('should enforce unique token constraint', async () => {
      await BlacklistedToken.create(sampleToken);
      await expect(BlacklistedToken.create(sampleToken)).rejects.toThrow();
    });
  });

  describe('isBlacklisted static method', () => {
    it('should return true for a blacklisted token', async () => {
      await BlacklistedToken.create(sampleToken);
      const result = await BlacklistedToken.isBlacklisted(sampleToken.token);
      expect(result).toBe(true);
    });

    it('should return false for a non-blacklisted token', async () => {
      const result = await BlacklistedToken.isBlacklisted('non.existent.token');
      expect(result).toBe(false);
    });
  });
});
