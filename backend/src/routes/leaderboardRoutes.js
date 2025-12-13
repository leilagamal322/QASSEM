const express = require('express');
const router = express.Router();
const { getLeaderboard, getUserRank } = require('../controllers/leaderboardController');
const { authenticate, optionalAuth } = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');
const { getLeaderboardSchema } = require('../validators/leaderboardValidators');

// Public leaderboard (optional auth for personalized data)
router.get('/', optionalAuth, validateRequest(getLeaderboardSchema), getLeaderboard);

// Get user rank (requires authentication)
router.get('/user/:userId', authenticate, getUserRank);

// Get own rank (userId from token)
router.get('/user', authenticate, getUserRank);

module.exports = router;

