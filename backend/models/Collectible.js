const mongoose = require("mongoose");

const collectible = new mongoose.Schema({
  name: {
    type: String,
    required: true,
  },
  rarity: {
    type: Number,
    required: true,
  },
  index: {
    type: Number,
    required: true,
    validate: {
      validator: async function(value) {
        const existingIndex = await this.constructor.findOne({
          rarity: this.rarity,
          index: value,
          _id: {$ne: this._id}
        });
        return !existingIndex;
      },
      message: "Collectible with this index already exists",
    }
  },
  sourceProject: {
    type: String,
  },
  quote: {
    type: String,
  },
  birthDate: {
    type: Date,
  },
  expression: {
    type: String,
  },
  artwork: {
    type: String,
  },
});

collectible.index({rarity: 1, index: 1}, {unique: true});

module.exports = mongoose.model("Collectible", collectible);