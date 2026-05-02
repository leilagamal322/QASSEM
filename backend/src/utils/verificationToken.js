const crypto = require('crypto');

function generateVerificationToken() {
  return crypto.randomBytes(32).toString('hex');
}

function hashVerificationToken(token) {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

/**
 * Constant-time compare of raw token to stored SHA-256 hex hash.
 */
function tokenMatchesHash(plainToken, storedHashHex) {
  if (!plainToken || !storedHashHex || typeof storedHashHex !== 'string') {
    return false;
  }
  const computed = hashVerificationToken(plainToken);
  try {
    const a = Buffer.from(computed, 'hex');
    const b = Buffer.from(storedHashHex, 'hex');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

module.exports = {
  generateVerificationToken,
  hashVerificationToken,
  tokenMatchesHash
};
