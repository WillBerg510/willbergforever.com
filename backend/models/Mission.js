const mongoose = require("mongoose");

const mission = new mongoose.Schema({
  region: {
    type: String,
    required: true,
  },
  deadline: {
    type: Date,
    required: true,
  },
  times: {
    type: Map,
    of: Number,
    required: true,
  },
  codes: {
    type: Map,
    of: String,
    required: true,
  },
  claimed: {
    type: Array,
    of: String,
    required: true,
  }
});

module.exports = mongoose.model("Mission", mission);