const mongoose = require('mongoose');

// This model is optional - you can also query Progress directly
// But having a separate collection allows for better performance and caching
const leaderboardEntrySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
    // Index automatically created by 'unique: true'
  },
  username: {
    type: String,
    required: true
  },
  score: {
    type: Number,
    required: true,
    default: 0
  },
  level: {
    type: Number,
    default: 1
  },
  memoryFragmentsCount: {
    type: Number,
    default: 0
  },
  lastUpdated: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Compound index for efficient leaderboard queries
leaderboardEntrySchema.index({ score: -1, lastUpdated: -1 });

// Static method to update leaderboard entry
leaderboardEntrySchema.statics.updateEntry = async function(userId, progressData) {
  return await this.findOneAndUpdate(
    { userId },
    {
      userId,
      username: progressData.username || 'Anonymous',
      score: progressData.score || 0,
      level: progressData.level || 1,
      memoryFragmentsCount: progressData.memoryFragments?.length || 0,
      lastUpdated: new Date()
    },
    { upsert: true, new: true }
  );
};

// Static method to get leaderboard with pagination
leaderboardEntrySchema.statics.getLeaderboard = async function(limit = 10, offset = 0) {
  const entries = await this.find()
    .sort({ score: -1, lastUpdated: -1 })
    .limit(limit)
    .skip(offset)
    .select('username score level memoryFragmentsCount lastUpdated')
    .lean();

  const total = await this.countDocuments();

  return {
    entries,
    total,
    limit,
    offset,
    hasMore: offset + limit < total
  };
};

// Static method to get user rank
leaderboardEntrySchema.statics.getUserRank = async function(userId) {
  const userEntry = await this.findOne({ userId });
  if (!userEntry) return null;

  const rank = await this.countDocuments({
    $or: [
      { score: { $gt: userEntry.score } },
      { score: userEntry.score, lastUpdated: { $lt: userEntry.lastUpdated } }
    ]
  }) + 1;

  return {
    rank,
    score: userEntry.score,
    level: userEntry.level
  };
};

module.exports = mongoose.model('Leaderboard', leaderboardEntrySchema);

