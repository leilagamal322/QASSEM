const express = require('express');
const router = express.Router();
const { register, login, refreshToken, getProfile, logout } = require('../controllers/authController');
const { authenticate } = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');
const { registerSchema, loginSchema, refreshTokenSchema, logoutSchema } = require('../validators/authValidators');

// Public routes
router.post('/register', validateRequest(registerSchema), register);
router.post('/login', validateRequest(loginSchema), login);
router.post('/refresh', validateRequest(refreshTokenSchema), refreshToken);
router.post('/logout', validateRequest(logoutSchema), logout);

// Protected routes
router.get('/profile', authenticate, getProfile);

module.exports = router;

