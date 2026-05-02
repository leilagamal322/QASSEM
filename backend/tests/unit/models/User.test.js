require('../../setup');
const mongoose = require('mongoose');
const User = require('../../../src/models/User');

describe('User Model', () => {

  describe('Schema Validation', () => {
    it('should create a user with valid fields', async () => {
      const userData = {
        username: 'testplayer',
        email: 'test@example.com',
        password: 'securePass123'
      };
      const user = await User.create(userData);

      expect(user._id).toBeDefined();
      expect(user.username).toBe('testplayer');
      expect(user.email).toBe('test@example.com');
      expect(user.isActive).toBe(true);
      expect(user.createdAt).toBeDefined();
    });

    it('should require username', async () => {
      const user = new User({ email: 'a@b.com', password: 'password123' });
      const err = user.validateSync();
      expect(err.errors.username).toBeDefined();
    });

    it('should require email', async () => {
      const user = new User({ username: 'abc', password: 'password123' });
      const err = user.validateSync();
      expect(err.errors.email).toBeDefined();
    });

    it('should require password when not using Google sign-in', async () => {
      await expect(
        User.create({ username: 'abc', email: 'a@b.com' })
      ).rejects.toThrow(/password/i);
    });

    it('should allow Google-only user without password', async () => {
      const user = await User.create({
        username: 'guser',
        email: 'guser@example.com',
        googleId: 'sub-123',
        emailVerified: true
      });
      expect(user.googleId).toBe('sub-123');
      expect(user.password).toBeUndefined();
    });

    it('should reject username shorter than 3 characters', async () => {
      const user = new User({ username: 'ab', email: 'a@b.com', password: 'password123' });
      const err = user.validateSync();
      expect(err.errors.username).toBeDefined();
    });

    it('should reject username longer than 30 characters', async () => {
      const user = new User({
        username: 'a'.repeat(31),
        email: 'a@b.com',
        password: 'password123'
      });
      const err = user.validateSync();
      expect(err.errors.username).toBeDefined();
    });

    it('should reject username with special characters', async () => {
      const user = new User({
        username: 'user@name!',
        email: 'a@b.com',
        password: 'password123'
      });
      const err = user.validateSync();
      expect(err.errors.username).toBeDefined();
    });

    it('should reject invalid email format', async () => {
      const user = new User({
        username: 'validuser',
        email: 'not-an-email',
        password: 'password123'
      });
      const err = user.validateSync();
      expect(err.errors.email).toBeDefined();
    });

    it('should reject password shorter than 8 characters', async () => {
      const user = new User({
        username: 'validuser',
        email: 'a@b.com',
        password: 'short'
      });
      const err = user.validateSync();
      expect(err.errors.password).toBeDefined();
    });

    it('should enforce unique username', async () => {
      await User.create({ username: 'uniqueuser', email: 'first@test.com', password: 'password123' });
      await expect(
        User.create({ username: 'uniqueuser', email: 'second@test.com', password: 'password123' })
      ).rejects.toThrow();
    });

    it('should enforce unique email', async () => {
      await User.create({ username: 'user_one', email: 'same@test.com', password: 'password123' });
      await expect(
        User.create({ username: 'user_two', email: 'same@test.com', password: 'password123' })
      ).rejects.toThrow();
    });

    it('should lowercase email before saving', async () => {
      const user = await User.create({
        username: 'casetest',
        email: 'UPPER@CASE.COM',
        password: 'password123'
      });
      expect(user.email).toBe('upper@case.com');
    });
  });

  describe('Password Hashing', () => {
    it('should hash the password before saving', async () => {
      const rawPassword = 'myPlainPassword';
      const user = await User.create({
        username: 'hashtest',
        email: 'hash@test.com',
        password: rawPassword
      });
      const savedUser = await User.findById(user._id).select('+password');
      expect(savedUser.password).not.toBe(rawPassword);
      expect(savedUser.password.startsWith('$2')).toBe(true);
    });

    it('should not re-hash if password is not modified', async () => {
      const user = await User.create({
        username: 'nohash',
        email: 'nohash@test.com',
        password: 'password123'
      });
      const savedUser = await User.findById(user._id).select('+password');
      const firstHash = savedUser.password;

      savedUser.username = 'nohash_renamed';
      await savedUser.save();

      const reloaded = await User.findById(user._id).select('+password');
      expect(reloaded.password).toBe(firstHash);
    });
  });

  describe('comparePassword', () => {
    it('should return true for correct password', async () => {
      const user = await User.create({
        username: 'compare_ok',
        email: 'compare_ok@test.com',
        password: 'correctPassword'
      });
      const savedUser = await User.findById(user._id).select('+password');
      const result = await savedUser.comparePassword('correctPassword');
      expect(result).toBe(true);
    });

    it('should return false for wrong password', async () => {
      const user = await User.create({
        username: 'compare_fail',
        email: 'compare_fail@test.com',
        password: 'correctPassword'
      });
      const savedUser = await User.findById(user._id).select('+password');
      const result = await savedUser.comparePassword('wrongPassword');
      expect(result).toBe(false);
    });
  });

  describe('toJSON', () => {
    it('should not include password in JSON output', async () => {
      const user = await User.create({
        username: 'jsontest',
        email: 'json@test.com',
        password: 'password123'
      });
      const savedUser = await User.findById(user._id).select('+password');
      const json = savedUser.toJSON();
      expect(json.password).toBeUndefined();
    });
  });

  describe('Default Values', () => {
    it('should default isActive to true', async () => {
      const user = await User.create({
        username: 'defaults',
        email: 'defaults@test.com',
        password: 'password123'
      });
      expect(user.isActive).toBe(true);
    });

    it('should not have lastLogin by default', async () => {
      const user = await User.create({
        username: 'nologin',
        email: 'nologin@test.com',
        password: 'password123'
      });
      expect(user.lastLogin).toBeUndefined();
    });
  });
});
