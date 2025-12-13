const express = require('express');
const router = express.Router();
const {
  getProgress,
  saveProgress,
  deleteProgress,
  addMemoryFragment
} = require('../controllers/progressController');
const { authenticate } = require('../middleware/auth');
const validateRequest = require('../middleware/validateRequest');
const { saveProgressSchema } = require('../validators/progressValidators');

// All progress routes require authentication
router.use(authenticate);

// Get user's own progress (userId from token)
router.get('/', getProgress);

// Get specific user progress
router.get('/:userId', getProgress);

// Save progress
router.post('/:userId', validateRequest(saveProgressSchema), saveProgress);

// Save own progress (userId from token)
router.post('/', validateRequest(saveProgressSchema), saveProgress);

// Delete progress
router.delete('/:userId', deleteProgress);

// Add memory fragment
router.post('/fragments/add', addMemoryFragment);

module.exports = router;

