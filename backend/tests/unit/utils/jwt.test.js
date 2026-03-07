const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-jwt-secret-key-for-testing';
process.env.JWT_REFRESH_SECRET = 'test-jwt-refresh-secret-key-for-testing';
process.env.JWT_EXPIRE = '15m';
process.env.JWT_REFRESH_EXPIRE = '7d';

const {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken
} = require('../../../src/utils/jwt');

describe('JWT Utility', () => {

  const mockPayload = { userId: '507f1f77bcf86cd799439011' };

  describe('generateAccessToken', () => {
    it('should generate a valid JWT access token', () => {
      const token = generateAccessToken(mockPayload);
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });

    it('should include userId in token payload', () => {
      const token = generateAccessToken(mockPayload);
      const decoded = jwt.decode(token);
      expect(decoded.userId).toBe(mockPayload.userId);
    });

    it('should set correct issuer and audience', () => {
      const token = generateAccessToken(mockPayload);
      const decoded = jwt.decode(token);
      expect(decoded.iss).toBe('qassem-backend');
      expect(decoded.aud).toBe('qassem-client');
    });

    it('should set an expiration time', () => {
      const token = generateAccessToken(mockPayload);
      const decoded = jwt.decode(token);
      expect(decoded.exp).toBeDefined();
      expect(decoded.exp).toBeGreaterThan(decoded.iat);
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate a valid JWT refresh token', () => {
      const token = generateRefreshToken(mockPayload);
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token.split('.')).toHaveLength(3);
    });

    it('should have a longer expiry than access token', () => {
      const accessToken = generateAccessToken(mockPayload);
      const refreshToken = generateRefreshToken(mockPayload);
      const accessDecoded = jwt.decode(accessToken);
      const refreshDecoded = jwt.decode(refreshToken);
      const accessLifetime = accessDecoded.exp - accessDecoded.iat;
      const refreshLifetime = refreshDecoded.exp - refreshDecoded.iat;
      expect(refreshLifetime).toBeGreaterThan(accessLifetime);
    });
  });

  describe('verifyAccessToken', () => {
    it('should verify and decode a valid access token', () => {
      const token = generateAccessToken(mockPayload);
      const decoded = verifyAccessToken(token);
      expect(decoded.userId).toBe(mockPayload.userId);
    });

    it('should throw on an invalid token', () => {
      expect(() => verifyAccessToken('invalid.token.here')).toThrow();
    });

    it('should throw on an expired token', () => {
      const expiredToken = jwt.sign(
        mockPayload,
        process.env.JWT_SECRET,
        { expiresIn: '0s', issuer: 'qassem-backend', audience: 'qassem-client' }
      );
      expect(() => verifyAccessToken(expiredToken)).toThrow();
    });

    it('should throw if signed with wrong secret', () => {
      const token = jwt.sign(mockPayload, 'wrong-secret', {
        expiresIn: '15m',
        issuer: 'qassem-backend',
        audience: 'qassem-client'
      });
      expect(() => verifyAccessToken(token)).toThrow();
    });
  });

  describe('verifyRefreshToken', () => {
    it('should verify and decode a valid refresh token', () => {
      const token = generateRefreshToken(mockPayload);
      const decoded = verifyRefreshToken(token);
      expect(decoded.userId).toBe(mockPayload.userId);
    });

    it('should throw on an invalid token', () => {
      expect(() => verifyRefreshToken('invalid.token.string')).toThrow();
    });

    it('should not verify an access token as a refresh token', () => {
      const accessToken = generateAccessToken(mockPayload);
      expect(() => verifyRefreshToken(accessToken)).toThrow();
    });
  });
});
