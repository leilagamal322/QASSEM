const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const BlacklistedToken = require('../models/BlacklistedToken');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const {
  generateVerificationToken,
  hashVerificationToken
} = require('../utils/verificationToken');
const { sendVerificationEmail, HOURS_48 } = require('../services/emailService');
const logger = require('../utils/logger');

function getResendCooldownMs() {
  const v = parseInt(process.env.EMAIL_RESEND_COOLDOWN_MS, 10);
  return Number.isNaN(v) ? 60_000 : v;
}

function bypassEmailVerification() {
  return process.env.BYPASS_EMAIL_VERIFICATION === 'true';
}

async function issueTokensForUser(user, res, status = 200) {
  const accessToken = generateAccessToken({ userId: user._id });
  const refreshToken = generateRefreshToken({ userId: user._id });
  res.status(status).json({
    success: true,
    data: {
      user: {
        id: user._id,
        username: user.username,
        email: user.email,
        emailVerified: user.emailVerified
      },
      tokens: {
        accessToken,
        refreshToken
      }
    }
  });
}

/**
 * Register new user (password). Sends verification email; no JWT until verified unless bypass.
 */
const register = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    const existingUser = await User.findOne({
      $or: [{ email }, { username }]
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'User with this email or username already exists'
      });
    }

    const bypass = bypassEmailVerification();
    const plainToken = generateVerificationToken();

    const user = await User.create({
      username,
      email,
      password,
      emailVerified: bypass,
      ...(bypass
        ? {}
        : {
          emailVerificationTokenHash: hashVerificationToken(plainToken),
          emailVerificationExpires: new Date(Date.now() + HOURS_48),
          emailVerificationSentAt: new Date()
        })
    });

    if (!bypass) {
      try {
        await sendVerificationEmail(email, plainToken);
      } catch (err) {
        logger.error('Failed to send verification email', err);
        await User.findByIdAndDelete(user._id);
        return res.status(503).json({
          success: false,
          error: 'Could not send verification email. Please try again later.'
        });
      }
    }

    logger.info(`New user registered: ${user.username} (${user.email})`);

    if (bypass) {
      return issueTokensForUser(user, res, 201);
    }

    return res.status(201).json({
      success: true,
      message: 'Registration successful. Please check your email to verify your account before signing in.',
      data: {
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          emailVerified: false
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

const verifyEmailCore = async (token) => {
  if (!token || typeof token !== 'string') {
    return { error: 'Token is required', status: 400 };
  }

  const computedHash = hashVerificationToken(token);
  const user = await User.findOne({
    emailVerificationTokenHash: computedHash,
    emailVerificationExpires: { $gt: new Date() }
  }).select('+emailVerificationTokenHash');

  if (!user) {
    return { error: 'Invalid or expired verification token', status: 400 };
  }

  await User.updateOne(
    { _id: user._id },
    {
      $set: { emailVerified: true },
      $unset: { emailVerificationTokenHash: 1, emailVerificationExpires: 1 }
    }
  );

  const updated = await User.findById(user._id);
  return { user: updated };
};

/**
 * POST /verify-email { token }
 */
const verifyEmailPost = async (req, res, next) => {
  try {
    const result = await verifyEmailCore(req.body.token);
    if (result.error) {
      return res.status(result.status).json({ success: false, error: result.error });
    }
    return res.json({
      success: true,
      message: 'Email verified. You can sign in now.',
      data: {
        user: {
          id: result.user._id,
          username: result.user.username,
          email: result.user.email,
          emailVerified: true
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /verify-email?token= — browser link from email; optional redirect
 */
const verifyEmailGet = async (req, res, next) => {
  try {
    const result = await verifyEmailCore(req.query.token);
    if (result.error) {
      if (process.env.APP_VERIFY_FAIL_URL) {
        return res.redirect(302, process.env.APP_VERIFY_FAIL_URL);
      }
      return res.status(result.status).json({ success: false, error: result.error });
    }
    if (process.env.APP_VERIFY_SUCCESS_URL) {
      return res.redirect(302, process.env.APP_VERIFY_SUCCESS_URL);
    }
    return res.json({
      success: true,
      message: 'Email verified. You can sign in now.'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /resend-verification { email }
 */
const resendVerification = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user || user.googleId) {
      return res.json({
        success: true,
        message: 'If an account exists for this email, a verification message will be sent.'
      });
    }

    if (user.emailVerified) {
      return res.status(400).json({
        success: false,
        error: 'Email is already verified'
      });
    }

    if (
      user.emailVerificationSentAt &&
      Date.now() - user.emailVerificationSentAt.getTime() < getResendCooldownMs()
    ) {
      return res.status(429).json({
        success: false,
        error: 'Please wait before requesting another verification email'
      });
    }

    const plainToken = generateVerificationToken();
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          emailVerificationTokenHash: hashVerificationToken(plainToken),
          emailVerificationExpires: new Date(Date.now() + HOURS_48),
          emailVerificationSentAt: new Date()
        }
      }
    );

    await sendVerificationEmail(email, plainToken);

    return res.json({
      success: true,
      message: 'If an account exists for this email, a verification message will be sent.'
    });
  } catch (error) {
    next(error);
  }
};

function suggestUsernameBase(email) {
  const local = email.split('@')[0].replace(/[^a-zA-Z0-9_]/g, '').slice(0, 24);
  if (local.length >= 3) return local;
  return `user_${crypto.randomBytes(3).toString('hex')}`;
}

async function allocateUsername(email) {
  const base = suggestUsernameBase(email);
  let candidate = base.slice(0, 30);
  for (let i = 0; i < 50; i += 1) {
    const exists = await User.findOne({ username: candidate });
    if (!exists) return candidate;
    const suffix = crypto.randomBytes(2).toString('hex');
    candidate = `${base}_${suffix}`.slice(0, 30);
  }
  return `u_${crypto.randomBytes(12).toString('hex')}`.slice(0, 30);
}

/**
 * POST /google { idToken }
 */
const googleAuth = async (req, res, next) => {
  try {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      return res.status(503).json({
        success: false,
        error: 'Google sign-in is not configured'
      });
    }

    const { idToken } = req.body;
    const client = new OAuth2Client(clientId);
    const ticket = await client.verifyIdToken({
      idToken,
      audience: clientId
    });
    const payload = ticket.getPayload();
    if (!payload || !payload.sub || !payload.email) {
      return res.status(401).json({
        success: false,
        error: 'Invalid Google token payload'
      });
    }

    const googleId = payload.sub;
    const email = payload.email.toLowerCase();
    const verifiedByGoogle = Boolean(payload.email_verified);

    let user = await User.findOne({ googleId });

    if (user) {
      if (!user.isActive) {
        return res.status(403).json({
          success: false,
          error: 'Account is deactivated'
        });
      }
      user.lastLogin = new Date();
      await user.save();
      logger.info(`Google login: ${user.username} (${user.email})`);
      return issueTokensForUser(user, res);
    }

    const byEmail = await User.findOne({ email });

    if (byEmail) {
      if (byEmail.googleId && byEmail.googleId !== googleId) {
        return res.status(409).json({
          success: false,
          error: 'This email is linked to a different Google account'
        });
      }
      if (!verifiedByGoogle) {
        return res.status(403).json({
          success: false,
          error: 'Google has not verified this email address'
        });
      }
      byEmail.googleId = googleId;
      byEmail.emailVerified = true;
      byEmail.lastLogin = new Date();
      await byEmail.save();
      logger.info(`Google linked to existing user: ${byEmail.username}`);
      return issueTokensForUser(byEmail, res);
    }

    if (!verifiedByGoogle) {
      return res.status(403).json({
        success: false,
        error: 'Google has not verified this email address'
      });
    }

    const username = await allocateUsername(email);
    user = await User.create({
      username,
      email,
      googleId,
      emailVerified: true
    });

    logger.info(`New Google user: ${user.username} (${user.email})`);
    return issueTokensForUser(user, res, 201);
  } catch (error) {
    logger.error('Google auth error', error);
    if (error.message && error.message.includes('Token used too late')) {
      return res.status(401).json({ success: false, error: 'Google token expired or invalid' });
    }
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        error: 'Account is deactivated'
      });
    }

    if (!user.emailVerified && !user.googleId) {
      return res.status(403).json({
        success: false,
        code: 'EMAIL_NOT_VERIFIED',
        error: 'Please verify your email before signing in'
      });
    }

    const isPasswordValid = await user.comparePassword(password);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      });
    }

    user.lastLogin = new Date();
    await user.save();

    logger.info(`User logged in: ${user.username} (${user.email})`);

    return issueTokensForUser(user, res);
  } catch (error) {
    next(error);
  }
};

const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        error: 'Refresh token is required'
      });
    }

    const isBlacklisted = await BlacklistedToken.isBlacklisted(token);
    if (isBlacklisted) {
      return res.status(401).json({
        success: false,
        error: 'Token has been revoked'
      });
    }

    const decoded = verifyRefreshToken(token);

    const user = await User.findById(decoded.userId);

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        error: 'User not found or inactive'
      });
    }

    if (!user.emailVerified && !user.googleId) {
      return res.status(403).json({
        success: false,
        code: 'EMAIL_NOT_VERIFIED',
        error: 'Please verify your email'
      });
    }

    const accessToken = generateAccessToken({ userId: user._id });

    res.json({
      success: true,
      data: {
        accessToken
      }
    });
  } catch (error) {
    next(error);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.userId);

    res.json({
      success: true,
      data: {
        user: {
          id: user._id,
          username: user.username,
          email: user.email,
          emailVerified: user.emailVerified,
          createdAt: user.createdAt,
          lastLogin: user.lastLogin
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        error: 'Refresh token is required'
      });
    }

    const isBlacklisted = await BlacklistedToken.isBlacklisted(token);
    if (isBlacklisted) {
      return res.json({
        success: true,
        message: 'Already logged out'
      });
    }

    let decoded;
    try {
      decoded = verifyRefreshToken(token);
    } catch {
      return res.json({
        success: true,
        message: 'Logged out successfully'
      });
    }

    await BlacklistedToken.create({
      token,
      userId: decoded.userId,
      expiresAt: new Date(decoded.exp * 1000)
    });

    logger.info(`User logged out: ${decoded.userId}`);

    res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  refreshToken,
  getProfile,
  logout,
  verifyEmailPost,
  verifyEmailGet,
  resendVerification,
  googleAuth
};
