const express = require('express');
const router = express.Router();
const Collectible = require("../models/Collectible.js");
const User = require("../models/User.js");
const Race = require("../models/Race.js");
const FactoryEvent = require("../models/FactoryEvent.js");
const Mission = require("../models/Mission.js");
const auth = require("../utils/auth.js");
const jwt = require('jsonwebtoken');
const { refreshRaces, refreshMissions } = require("../utils/refreshEvents.js");
const { uploadToS3, deleteFromS3 } = require("../utils/s3Client.js");
const formidable = require('express-formidable');

// Post a new collectible using FormData which will upload an image to the AWS S3 bucket
router.post("/", auth, formidable({
  maxFileSize: 20 * 1024 * 1024 * 1024,
}), async (req, res) => {
  const { name, rarity, index, sourceProject, quote, birthDate, expression } = req.fields;
  try {
    const newCollectible = new Collectible({
      name,
      rarity,
      index,
      sourceProject,
      quote,
      birthDate: birthDate || null,
      expression,
      artwork: null,
    });
    await newCollectible.validate();

    if (req.files?.artwork) {
      const fileName = await uploadToS3(req.files.artwork, "artwork");
      newCollectible.artwork = `https://s3.us-east-1.amazonaws.com/${process.env.S3_BUCKET}/${fileName}`;
    }
    await newCollectible.save();
    res.status(201).json({collectible: newCollectible});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Update collectible
router.patch("/one/:id", auth, formidable({
  maxFileSize: 20 * 1024 * 1024 * 1024,
}), async (req, res) => {
  try {
    const collectible = await Collectible.findById(req.params.id);
    if (!collectible) {
      return res.status(404).json({error: "Requested collectible does not exist"});
    }

    ["name", "rarity", "index", "sourceProject", "quote", "birthDate", "expression"].forEach(field => {
      if (req.fields[field] !== undefined) {
        collectible[field] = field === "birthDate" && req.fields[field] === "" ? null : req.fields[field];
      }
    });
    await collectible.validate();

    if (req.files?.artwork) {
      const fileName = await uploadToS3(req.files.artwork, "artwork");
      const fileURL = `https://s3.us-east-1.amazonaws.com/${process.env.S3_BUCKET}/${fileName}`;
      const oldArtworkKey = collectible.artwork?.split(`${process.env.S3_BUCKET}/`)[1];
      if (oldArtworkKey) await deleteFromS3(oldArtworkKey);
      collectible.artwork = fileURL;
    } else if (req.fields.removeArtwork === "true") {
      const artworkKey = collectible.artwork?.split(`${process.env.S3_BUCKET}/`)[1];
      if (artworkKey) await deleteFromS3(artworkKey);
      collectible.artwork = null;
    }

    const updatedCollectible = await collectible.save();
    res.status(200).json({updatedCollectible});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Delete a collectible from its ID
router.delete("/one/:id", auth, async (req, res) => {
  try {
    const collectible = await Collectible.findByIdAndDelete(req.params.id);
    if (!collectible) {
      return res.status(404).json({error: "Collectible with that ID does not exist"});
    }

    const artworkKey = collectible.artwork?.split(`${process.env.S3_BUCKET}/`)[1];
    if (artworkKey) await deleteFromS3(artworkKey);

    res.status(204).json({message: "Collectible deleted"});
  } catch (err) {
    res.status(500).json({error: "Error deleting collectible"});
  }
});

// Get all collectibles
router.get("/", auth, async (req, res) => {
  try {
    const collectibles = await Collectible.find();
    res.status(200).json({collectibles});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Get collectible by ID
router.get("/one/:id", auth, async (req, res) => {
  try {
    const collectible = await Collectible.findById(req.params.id);
    if (!collectible) {
      return res.status(404).json({error: "Requested collectible does not exist"});
    }
    res.status(200).json({collectible});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Get collectibles owned by the user
router.get("/owned", async (req, res) => {
  try {
    const user_token = req.cookies?.user_auth_token;
    if (!user_token) return res.status(401).json({error: "Missing cookie"});
    const decoded = jwt.verify(user_token, process.env.USER_ACCESS_TOKEN_SECRET);
    const user = await User.findOne({userId: decoded.user});
    const collectibles = (await Collectible.find()
      .select(["_id", "name", "rarity", "index", "sourceProject", "quote", "birthDate", "expression", "artwork"])
      .lean()
    ).map(collectible => ({
      ...collectible,
      count: user?.collectibles?.get(String(collectible._id)),
    }));
    collectibles.forEach(collectible => {
      if (collectible.count === undefined) {
        delete collectible.name;
        delete collectible.sourceProject;
        delete collectible.quote;
        delete collectible.birthDate;
        delete collectible.expression;
        delete collectible.artwork;
        delete collectible.count;
      }
    });
    res.status(200).json({collectibles: collectibles});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Get status of whether daily collectible card is available
router.get("/daily", async (req, res) => {
  try {
    const user_token = req.cookies?.user_auth_token;
    if (!user_token) return res.status(401).json({error: "Missing cookie"});
    const decoded = jwt.verify(user_token, process.env.USER_ACCESS_TOKEN_SECRET);
    const today = new Date((new Date()).getTime() - (7 * 60 * 60 * 1000));
    const todayDate = today.toISOString().split('T')[0];
    const user = await User.findOne({userId: decoded.user});
    return res.status(200).json({
      available: !user.lastDailyClaim || user.lastDailyClaim.toISOString().split('T')[0] < todayDate,
      location: user.dailyCollectibleLocation,
    });
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Get status of whether races collectible card is available
router.get("/races", refreshRaces, async (req, res) => {
  try {
    const user_token = req.cookies?.user_auth_token;
    if (!user_token) return res.status(401).json({error: "Missing cookie"});
    const decoded = jwt.verify(user_token, process.env.USER_ACCESS_TOKEN_SECRET);
    const today = new Date((new Date()).getTime() - (7 * 60 * 60 * 1000));
    const todayDate = today.toISOString().split('T')[0];
    const user = await User.findOne({userId: decoded.user});
    const races = await Race.find().select("times");
    return res.status(200).json(
      races.every(race => race.times?.has(decoded.user)) && (!user.lastRacesClaim || user.lastRacesClaim.toISOString().split('T')[0] < todayDate)
    );
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Get status of whether account creation reward is available
router.get("/account", refreshRaces, async (req, res) => {
  try {
    const user_token = req.cookies?.user_auth_token;
    if (!user_token) return res.status(401).json({error: "Missing cookie"});
    const decoded = jwt.verify(user_token, process.env.USER_ACCESS_TOKEN_SECRET);
    const user = await User.findOne({userId: decoded.user});
    return res.status(200).json(!user.accountRewardClaimed && user.verified);
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Get status of whether factory collectible card is available
router.get("/factory", async (req, res) => {
  try {
    const user_token = req.cookies?.user_auth_token;
    if (!user_token) return res.status(401).json({error: "Missing cookie"});
    const decoded = jwt.verify(user_token, process.env.USER_ACCESS_TOKEN_SECRET);
    const user = await User.findOne({userId: decoded.user});
    const factoryEvent = await FactoryEvent.findOne().sort({date: -1});
    return res.status(200).json(
      (!user.lastFactoryClaim || user.lastFactoryClaim != factoryEvent._id) && factoryEvent.claimed.includes(decoded.user)
    );
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

const drawCard = async () => {
  const rarityNumber = Math.floor(Math.random() * 100);
  const rarity = rarityNumber < 1 ? 3 : rarityNumber < 10 ? 2 : 1;
  const [collectible] = await Collectible.aggregate([
    { $match: {rarity} },
    { $sample: {size: 1}},
  ]);
  return collectible;
}

// Draw daily collectible card
router.patch("/daily", async (req, res) => {
  try {
    const user_token = req.cookies?.user_auth_token;
    if (!user_token) return res.status(401).json({error: "Missing cookie"});
    const decoded = jwt.verify(user_token, process.env.USER_ACCESS_TOKEN_SECRET);
    const today = new Date((new Date()).getTime() - (7 * 60 * 60 * 1000));
    const todayDate = today.toISOString().split('T')[0];
    const user = await User.findOne({userId: decoded.user});
    if (user.lastDailyClaim && user.lastDailyClaim.toISOString().split('T')[0] >= todayDate) {
      return res.status(500).json({error: "Daily collectible already claimed today"});
    }
    const collectible = await drawCard(decoded.user);
    await User.findOneAndUpdate(
      {userId: decoded.user},
      {
        $inc: {[`collectibles.${collectible._id}`]: 1},
        $set: {
          lastDailyClaim: today,
          dailyCollectibleLocation: Math.floor(Math.random() * 5),
        },
      },
      {upsert: true},
    );
    collectible.totalInRarity = await Collectible.countDocuments({rarity: collectible.rarity});
    res.status(200).json({collectible});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Draw races collectible card
router.patch("/races", refreshRaces, async (req, res) => {
  try {
    const user_token = req.cookies?.user_auth_token;
    if (!user_token) return res.status(401).json({error: "Missing cookie"});
    const decoded = jwt.verify(user_token, process.env.USER_ACCESS_TOKEN_SECRET);
    const today = new Date((new Date()).getTime() - (7 * 60 * 60 * 1000));
    const todayDate = today.toISOString().split('T')[0];
    const user = await User.findOne({userId: decoded.user});
    const races = await Race.find().select("times");
    if (!races.every(race => race.times?.has(decoded.user))) {
      return res.status(500).json({error: "User has not completed all of the day's races"});
    }
    if (user.lastRacesClaim && user.lastRacesClaim.toISOString().split('T')[0] >= todayDate) {
      return res.status(500).json({error: "Races collectible already claimed today"});
    }
    const collectible = await drawCard(decoded.user);
    await User.findOneAndUpdate(
      {userId: decoded.user},
      {
        $inc: {[`collectibles.${collectible._id}`]: 1},
        $set: {lastRacesClaim: today},
      },
      {upsert: true},
    );
    collectible.totalInRarity = await Collectible.countDocuments({rarity: collectible.rarity});
    res.status(200).json({collectible});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Draw factory event collectible cards
router.patch("/factory", async (req, res) => {
  try {
    const user_token = req.cookies?.user_auth_token;
    if (!user_token) return res.status(401).json({error: "Missing cookie"});
    const decoded = jwt.verify(user_token, process.env.USER_ACCESS_TOKEN_SECRET);
    const user = await User.findOne({userId: decoded.user});
    const factoryEvent = await FactoryEvent.findOne().sort({date: -1});
    if (!factoryEvent.claimed.includes(decoded.user)) {
      return res.status(500).json({error: "User has not completed this factory event"});
    }
    if (user.lastFactoryClaim && user.lastFactoryClaim == factoryEvent._id) {
      return res.status(500).json({error: "Collectibles already claimed for this factory event"});
    }
    const collectibles = [];
    for (let i = 0; i < 3; i++) {
      const collectible = await drawCard(decoded.user);
      collectible.totalInRarity = await Collectible.countDocuments({
        rarity: collectible.rarity,
      });
      collectibles.push(collectible);
    }
    for (const collectible of collectibles) {
      await User.findOneAndUpdate(
        {userId: decoded.user},
        {
          $inc: {[`collectibles.${collectible._id}`]: 1},
          $set: {lastFactoryClaim: factoryEvent._id},
        },
        {upsert: true},
      );
    }
    res.status(200).json({collectibles});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Draw account creation reward card
router.patch("/account", async (req, res) => {
  try {
    const user_token = req.cookies?.user_auth_token;
    if (!user_token) return res.status(401).json({error: "Missing cookie"});
    const decoded = jwt.verify(user_token, process.env.USER_ACCESS_TOKEN_SECRET);
    const user = await User.findOne({userId: decoded.user});
    if (user.accountRewardClaimed) {
      return res.status(500).json({error: "User has already claimed account creation reward"});
    }
    const collectible = await drawCard(decoded.user);
    await User.findOneAndUpdate(
      {userId: decoded.user},
      {
        $inc: {[`collectibles.${collectible._id}`]: 1},
        $set: {accountRewardClaimed: true},
      }
    );
    collectible.totalInRarity = await Collectible.countDocuments({rarity: collectible.rarity});
    res.status(200).json({collectible});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Draw mission reward card
router.patch("/mission/:region", refreshMissions, async (req, res) => {
  try {
    const { region } = req.params;
    const user_token = req.cookies?.user_auth_token;
    if (!user_token) return res.status(401).json({error: "Missing cookie"});
    const decoded = jwt.verify(user_token, process.env.USER_ACCESS_TOKEN_SECRET);
    const mission = await Mission.findOne({region});
    if (mission.claimed.includes(decoded.user)) {
      return res.status(500).json({error: "User has already claimed this mission reward"});
    }
    const userTime = mission.times?.get(decoded.user);
    if (userTime == null || userTime < 180) {
      return res.status(500).json({error: "User has not completed this mission"});
    }
    const collectible = await drawCard(decoded.user);
    await User.findOneAndUpdate(
      {userId: decoded.user},
      {$inc: {[`collectibles.${collectible._id}`]: 1}}
    );
    await Mission.findOneAndUpdate({region}, {$addToSet: {claimed: decoded.user}});
    collectible.totalInRarity = await Collectible.countDocuments({rarity: collectible.rarity});
    res.status(200).json({collectible});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Trade in four of the same card for a draw of the next rarity
router.patch("/trade", async (req, res) => {
  try {
    const { collectibleId } = req.body;
    const user_token = req.cookies?.user_auth_token;
    if (!user_token) return res.status(401).json({error: "Missing cookie"});
    const decoded = jwt.verify(user_token, process.env.USER_ACCESS_TOKEN_SECRET);
    const tradeCollectible = await Collectible.findById(collectibleId);
    if (!tradeCollectible) return res.status(500).json({error: "Card does not exist"});
    if (tradeCollectible.rarity == 3) return res.status(500).json({error: "Cannot trade in an epic card"});
    const rarity = tradeCollectible.rarity + 1;
    const [collectible] = await Collectible.aggregate([
      { $match: {rarity} },
      { $sample: {size: 1}},
    ]);
    const user = await User.findOne({userId: decoded.user});
    if (!user) return res.status(500).json({error: "User does not exist"});
    const tradeCount = user.collectibles.get(collectibleId);
    if (!tradeCount || tradeCount < 4) return res.status(500).json({error: "User does not have at least 4 of this card"});
    user.collectibles.set(collectibleId, tradeCount - 4);
    user.collectibles.set(collectible._id, (user.collectibles.get(collectible._id) ?? 0) + 1);
    await user.save();
    res.status(200).json({collectible});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

module.exports = router;