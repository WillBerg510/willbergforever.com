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
  lastFactoryEventClaim: {
    type: String,
  }
});

module.exports = mongoose.model("User", user);