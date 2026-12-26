const mongoose = require("mongoose");

const user = new mongoose.Schema({
  email: {
    type: String,
  },
  verified: {
    type: Boolean,
    required: true,
    default: false,
  },
  verificationToken: {
    type: String,
  },
  signInVerified: {
    type: Boolean,
    default: false,
  },
  requestingUserId: {
    type: String,
  },
  userId: {
    type: String,
    required: true,
  },
  collectibles: {
    type: Map,
    of: Number,
  },
  lastDailyClaim: {
    type: Date,
  },
  dailyCollectibleLocation: {
    type: Number,
    required: true,
    default: 0,
  },
  lastRacesClaim: {
    type: Date,
  },
  lastFactoryClaim: {
    type: String,
  },
  accountRewardClaimed: {
    type: Boolean,
    default: false,
  }
});

module.exports = mongoose.model("User", user);