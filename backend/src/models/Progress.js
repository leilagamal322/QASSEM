const mongoose = require('mongoose');

const memoryFragmentSchema = new mongoose.Schema({
  fragmentId: {
    type: String,
    required: true
  },
  collectedAt: {
    type: Date,
    default: Date.now
  },
  location: {
    x: Number,
    y: Number,
    z: Number
  }
});

const progressSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
    // Index automatically created by 'unique: true'
  },
  level: {
    type: Number,
    default: 1,
    min: 1
  },
  score: {
    type: Number,
    default: 0,
    min: 0
  },
  playTime: {
    type: Number,
    default: 0, // in seconds
    min: 0
  },
  memoryFragments: [memoryFragmentSchema],
  gameState: {
    type: mongoose.Schema.Types.Mixed, // Flexible structure for game state
    default: {}
  },
  lastSaved: {
    type: Date,
    default: Date.now
  },
  version: {
    type: String,
    default: '1.0.0' // Game version for compatibility checks
  }
}, {
  timestamps: true
});

// Index for leaderboard queries (userId index already created by unique: true)
progressSchema.index({ score: -1 });

// Method to add memory fragment
progressSchema.methods.addMemoryFragment = function(fragmentId, location) {
  // Check if fragment already collected
  const existing = this.memoryFragments.find(f => f.fragmentId === fragmentId);
  if (existing) {
    return false; // Already collected
  }

  this.memoryFragments.push({
    fragmentId,
    location,
    collectedAt: new Date()
  });
  return true;
};

// Method to update score
progressSchema.methods.updateScore = function(points) {
  this.score = Math.max(0, this.score + points);
  this.lastSaved = new Date();
};

module.exports = mongoose.model('Progress', progressSchema);

