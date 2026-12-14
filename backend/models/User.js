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
  }
});

module.exports = mongoose.model("User", user);