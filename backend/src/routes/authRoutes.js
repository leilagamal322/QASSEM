const express = require('express');
const router = express.Router();
const { register, login, refreshToken, getProfile } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');
const { registerSchema, loginSchema, refreshTokenSchema } = require('../validators/authValidators');

// Public routes
router.post('/register', validateRequest(registerSchema), register);
router.post('/login', validateRequest(loginSchema), login);
router.post('/refresh', validateRequest(refreshTokenSchema), refreshToken);

// Protected routes
router.get('/profile', authenticate, getProfile);

module.exports = router;

