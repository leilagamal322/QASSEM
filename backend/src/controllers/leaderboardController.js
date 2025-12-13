const Leaderboard = require('../models/Leaderboard');

/**
 * Get leaderboard
 */
const getLeaderboard = async (req, res, next) => {
  try {
    const { limit = 10, offset = 0 } = req.query;

    const result = await Leaderboard.getLeaderboard(
      parseInt(limit),
      parseInt(offset)
    );

    res.json({
      success: true,
      data: {
        leaderboard: result.entries,
        pagination: {
          total: result.total,
          limit: result.limit,
          offset: result.offset,
          hasMore: result.hasMore
        }
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user's rank
 */
const getUserRank = async (req, res, next) => {
  try {
    const userId = req.params.userId || req.userId.toString();

    // Verify user can access this rank
    if (userId !== req.userId.toString()) {
      return res.status(403).json({
        success: false,
        error: 'Access denied'
      });
    }

    const rankData = await Leaderboard.getUserRank(userId);

    if (!rankData) {
      return res.status(404).json({
        success: false,
        error: 'User not found in leaderboard'
      });
    }

    res.json({
      success: true,
      data: {
        rank: rankData.rank,
        score: rankData.score,
        level: rankData.level
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getLeaderboard,
  getUserRank
};

