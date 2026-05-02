const request = require('supertest');
const User = require('../../src/models/User');
const { hashVerificationToken } = require('../../src/utils/verificationToken');

const AUTH_API = '/api/v1/auth';

/** Known plaintext token for tests (matches DB after setVerificationTokenForEmail). */
const TEST_VERIFY_PLAINTEXT = 'integration-test-verify-token-minimum-32-chars-ok!!';

/**
 * Overwrites the pending verification token so integration tests can verify without reading email.
 */
async function setVerificationTokenForEmail(email) {
  await User.updateOne(
    { email },
    {
      emailVerificationTokenHash: hashVerificationToken(TEST_VERIFY_PLAINTEXT),
      emailVerificationExpires: new Date(Date.now() + 3600000)
    }
  );
}

/**
 * Register → inject known verify token → POST verify-email → login. Returns full login body.data.
 */
async function registerVerifyAndLogin(app, { username, email, password }) {
  await request(app).post(`${AUTH_API}/register`).send({ username, email, password });
  await setVerificationTokenForEmail(email);
  const verifyRes = await request(app)
    .post(`${AUTH_API}/verify-email`)
    .send({ token: TEST_VERIFY_PLAINTEXT });
  if (verifyRes.status !== 200) {
    throw new Error(`verify-email failed: ${verifyRes.status} ${JSON.stringify(verifyRes.body)}`);
  }
  const loginRes = await request(app).post(`${AUTH_API}/login`).send({ email, password });
  if (loginRes.status !== 200) {
    throw new Error(`login failed: ${loginRes.status} ${JSON.stringify(loginRes.body)}`);
  }
  return loginRes.body.data;
}

module.exports = {
  AUTH_API,
  TEST_VERIFY_PLAINTEXT,
  setVerificationTokenForEmail,
  registerVerifyAndLogin
};
