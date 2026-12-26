const express = require('express');
const router = express.Router();
const Mission = require("../models/Mission.js");
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { refreshMissions } = require("../utils/refreshEvents.js");

// Get information for a mission
router.get("/region/:region", refreshMissions, async (req, res) => {
  try {
    const { region } = req.params;
    const user_token = req.cookies?.user_auth_token;
    if (!user_token) return res.status(500).json({error: "Missing cookie"});
    const decoded = jwt.verify(user_token, process.env.USER_ACCESS_TOKEN_SECRET);
    const mission = await Mission.findOne({region}).select(["deadline", "region", "times", "claimed"]).lean();
    mission.userTime = mission.times?.[decoded.user] || null;
    delete mission.times;
    mission.claimed = mission.claimed.includes(decoded.user);
    res.status(200).json({mission})
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Submit progress for a mission
router.patch("/submit/:region", refreshMissions, async (req, res) => {
  try {
    const {region} = req.params;
    const {time} = req.body;
    const {hash} = req.headers;
    const user_token = req.cookies?.user_auth_token;
    if (!user_token) return res.status(500).json({error: "Missing cookie"});
    const mission = await Mission.findOne({region});
    const decoded = jwt.verify(user_token, process.env.USER_ACCESS_TOKEN_SECRET);
    const expectedCode = mission.codes.get(decoded.user);
    if (!expectedCode) {
      return res.status(500).json({error: "Mission not initiated for this user"});
    }
    const expectedHash = crypto.createHmac("sha512", process.env.HMAC_SECRET)
      .update(`${region}/${time}/${expectedCode}`)
      .digest("hex");
    if (hash && crypto.timingSafeEqual(Buffer.from(expectedHash, "hex"), Buffer.from(hash, "hex"))) {
      await Mission.findByIdAndUpdate(
        mission.id,
        {$inc: {[`times.${decoded.user}`]: time}}
      );
      res.status(200).json("Mission progress submitted");
    } else {
      res.status(500).json({error: "Invalid code/hash"});
    }
  } catch (err) {
    res.status(500).json({error: err.message});
  }
})

module.exports = router;