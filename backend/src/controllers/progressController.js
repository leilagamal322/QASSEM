const Progress = require('../models/Progress');
const Leaderboard = require('../models/Leaderboard');
const User = require('../models/User');
const logger = require('../utils/logger');
const { withRetry, withTimeout } = require('../utils/db');

/**
 * Get user progress
 */
const getProgress = async (req, res, next) => {
  try {
    const userId = req.params.userId || req.userId.toString();

    // Verify user can access this progress
    if (userId !== req.userId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    let progress = await withTimeout(withRetry(() => Progress.findOne({ userId })));

    // Create progress if it doesn't exist
    if (!progress) {
      progress = await withTimeout(withRetry(() => Progress.create({ userId })));
    }

    res.json({
      success: true,
      data: {
        progress: {
          level: progress.level,
          score: progress.score,
          playTime: progress.playTime,
          memoryFragments: progress.memoryFragments,
          gameState: progress.gameState,
          lastSaved: progress.lastSaved,
          version: progress.version
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Save user progress
 */
const saveProgress = async (req, res, next) => {
  try {
    const userId = req.params.userId || req.userId.toString();

    // Verify user can save this progress
    if (userId !== req.userId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    const { level, score, playTime, memoryFragments, gameState, version } = req.body;

    // Find or create progress
    let progress = await withTimeout(withRetry(() => Progress.findOne({ userId })));

    if (!progress) {
      progress = await withTimeout(withRetry(() => Progress.create({ userId })));
    }

    // Update progress fields
    if (level !== undefined) progress.level = level;
    if (score !== undefined) progress.score = Math.max(0, score);
    if (playTime !== undefined) progress.playTime = Math.max(0, playTime);
    if (gameState !== undefined) progress.gameState = gameState;
    if (version !== undefined) progress.version = version;

    // Handle memory fragments
    if (memoryFragments && Array.isArray(memoryFragments)) {
      // Merge new fragments with existing ones (avoid duplicates)
      const existingFragmentIds = new Set(progress.memoryFragments.map(f => f.fragmentId));
      const newFragments = memoryFragments.filter(f => !existingFragmentIds.has(f.fragmentId));

      if (newFragments.length > 0) {
        progress.memoryFragments.push(...newFragments.map(f => ({
          fragmentId: f.fragmentId,
          location: f.location,
          collectedAt: new Date()
        })));
      }
    }

    progress.lastSaved = new Date();
    await withTimeout(withRetry(() => progress.save()));

    // Update leaderboard
    const user = await withTimeout(withRetry(() => User.findById(userId)));
    await withTimeout(withRetry(() => Leaderboard.updateEntry(userId, {
      username: user.username,
      score: progress.score,
      level: progress.level,
      memoryFragments: progress.memoryFragments
    })));

    logger.info(`Progress saved for user: ${userId}`);

    res.json({
      success: true,
      data: {
        progress: {
          level: progress.level,
          score: progress.score,
          playTime: progress.playTime,
          memoryFragments: progress.memoryFragments,
          gameState: progress.gameState,
          lastSaved: progress.lastSaved,
          version: progress.version
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete user progress
 */
const deleteProgress = async (req, res, next) => {
  try {
    const userId = req.params.userId || req.userId.toString();

    // Verify user can delete this progress
    if (userId !== req.userId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    await withTimeout(withRetry(() => Progress.findOneAndDelete({ userId })));
    await withTimeout(withRetry(() => Leaderboard.findOneAndDelete({ userId })));

    logger.info(`Progress deleted for user: ${userId}`);

    res.json({
      success: true,
      message: 'Progress deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Add memory fragment
 */
const addMemoryFragment = async (req, res, next) => {
  try {
    const userId = req.userId;
    const { fragmentId, location } = req.body;

    let progress = await withTimeout(withRetry(() => Progress.findOne({ userId })));

    if (!progress) {
      progress = await withTimeout(withRetry(() => Progress.create({ userId })));
    }

    const added = progress.addMemoryFragment(fragmentId, location);

    if (!added) {
      return res.status(400).json({
        success: false,
        error: 'Memory fragment already collected'
      });
    }

    await withTimeout(withRetry(() => progress.save()));

    res.json({
      success: true,
      data: {
        memoryFragments: progress.memoryFragments
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProgress,
  saveProgress,
  deleteProgress,
  addMemoryFragment
};

