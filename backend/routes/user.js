const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const cookieOptions = require('../utils/cookieOptions');
const User = require("../models/User.js");
const { Resend } = require("resend");

const resend = new Resend(process.env.RESEND_API_KEY);

// Verify whether a user's access token is valid
router.get("/verify", async (req, res) => {
  const token = req.cookies?.user_auth_token;
  if (token) {
    try {
      jwt.verify(token, process.env.USER_ACCESS_TOKEN_SECRET);
      res.status(200).json(true);
    } catch (err) {
      res.status(200).json(false);
    }
  } else {
    res.status(200).json(false);
  }
});

// User token acquisition
router.post("/", async (req, res) => {
  try {
    const userId = crypto.randomUUID();
    await User.create({userId});
    const accessToken = jwt.sign({user: userId}, process.env.USER_ACCESS_TOKEN_SECRET, {expiresIn: "15m"});
    res.cookie('user_auth_token', accessToken, cookieOptions({minutes: 15}));
    const refreshToken = jwt.sign({user: userId}, process.env.USER_REFRESH_TOKEN_SECRET, {expiresIn: "365d"});
    res.cookie('user_refresh_token', refreshToken, cookieOptions({days: 365}));
    res.status(200).json();
  } catch (err) {
    res.status(500).json({error: "User retrieval unsuccessful"});
  }
});

// User token renewal, return whether it is a success
router.post("/refresh", async (req, res) => {
  const refreshToken = req.cookies?.user_refresh_token;
  if (refreshToken) {
    try {
      const decoded = jwt.verify(refreshToken, process.env.USER_REFRESH_TOKEN_SECRET);
      const accessToken = jwt.sign({user: decoded.user}, process.env.USER_ACCESS_TOKEN_SECRET, {expiresIn: "15m"});
      res.cookie('user_auth_token', accessToken, cookieOptions({minutes: 15}));
      const newRefreshToken = jwt.sign({user: decoded.user}, process.env.USER_REFRESH_TOKEN_SECRET, {expiresIn: "365d"});
      res.cookie('user_refresh_token', newRefreshToken, cookieOptions({days: 365}));
      res.status(200).json(true);
    } catch (err) {
      res.status(200).json(false);
    }
  } else {
    res.status(200).json(false);
  }
});

// Send a verification email for account creation or login
router.post("/email", async (req, res) => {
  try {
    const { email, mode } = req.body;
    const user_token = req.cookies?.user_auth_token;
    if (!user_token) return res.status(401).json({error: "Missing cookie"});
    const existing = await User.findOne({email, verified: true});
    if (mode == "creation" && existing) return res.status(500).json({error: "This email is already in use."});
    else if (mode != "creation" && !existing) return res.status(500).json({error: "No verified account with this email exists."});
    const decoded = jwt.verify(user_token, process.env.USER_ACCESS_TOKEN_SECRET);
    const verificationToken = crypto.randomBytes(32).toString('hex');
    if (mode == "creation") {
      await User.findOneAndUpdate(
        {userId: decoded.user},
        {$set: {verificationToken, email}},
        {upsert: true}
      );
    } else {
      await User.findOneAndUpdate(
        {email, verified: true},
        {$set: {verificationToken, requestingUserId: decoded.user, signInVerified: false}}
      );
    }
    const { data, error } = await resend.emails.send({
      from: "Will Berg Forever <noreply@willbergforever.com>",
      to: [email],
      template: {
        id: mode == "creation" ? "account-creation" : "account-sign-in",
        variables: {
          link: `${process.env.DEV_MODE ? "http://localhost:5173" : "https://willbergforever.com"}/verify?token=${verificationToken}`,
        }
      }
    });
    if (error) return res.status(500).json({error: "Unable to send to this email address."});
    res.status(200).json("Email sent");
  } catch (err) {
    res.status(500).json({error: "Email could not be sent."});
  }
});

// Perform verification given a verification token
router.post("/verifyemail", async (req, res) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({error: "Missing verification token."});
    }
    const user = await User.findOne({verificationToken: token});
    if (!user) {
      return res.status(400).json({error: "Verification token is invalid or has expired. Please try again."});
    }
    const existing = await User.findOne({email: user.email, verified: true});
    if (existing && !user.requestingUserId) return res.status(400).json({error: "This email has already been used for another account."});
    if (user.requestingUserId) {
      await User.findOneAndUpdate(
        {verificationToken: token},
        {$set: {signInVerified: true, verificationToken: null}}
      );
    } else {
      await User.findOneAndUpdate(
        {verificationToken: token},
        {$set: {verified: true, verificationToken: null}}
      );
    }
    res.status(200).json("Email verified");
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Get email if user is verified, otherwise return false
router.get("/isverified", async (req, res) => {
  try {
    const user_token = req.cookies?.user_auth_token;
    if (!user_token) return res.status(401).json({error: "Missing cookie"});
    const decoded = jwt.verify(user_token, process.env.USER_ACCESS_TOKEN_SECRET);
    const user = await User.findOne({userId: decoded.user});
    if (!user) return res.status(500).json({error: "User does not exist"});
    res.status(200).json(user.verified ? user.email : false);
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// Attempt to get user token from account trying to be signed into
router.get("/signin", async (req, res) => {
  try {
    const user_token = req.cookies?.user_auth_token;
    if (!user_token) return res.status(401).json({error: "Missing cookie"});
    const decoded = jwt.verify(user_token, process.env.USER_ACCESS_TOKEN_SECRET);
    const user = await User.findOne({requestingUserId: decoded.user, signInVerified: true});
    if (!user) return res.status(200).json(false);
    const accessToken = jwt.sign({user: user.userId}, process.env.USER_ACCESS_TOKEN_SECRET, {expiresIn: "15m"});
    res.cookie('user_auth_token', accessToken, cookieOptions({minutes: 15}));
    const refreshToken = jwt.sign({user: user.userId}, process.env.USER_REFRESH_TOKEN_SECRET, {expiresIn: "365d"});
    res.cookie('user_refresh_token', refreshToken, cookieOptions({days: 365}));
    await User.findOneAndUpdate(
      {userId: user.userId},
      {requestingUserId: null, signInVerified: false},
    );
    res.status(200).json(true);
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

// User signout and revoking of refresh token
router.post("/signout", async (req, res) => {
  try {
    const refreshToken = req.cookies?.user_refresh_token;
    if (refreshToken) {
      res.clearCookie('user_refresh_token');
    }
    const accessToken = req.cookies?.user_auth_token;
    if (accessToken) {
      res.clearCookie('user_auth_token');
    }
    res.status(200).json({message: "Signed out"});
  } catch (err) {
    res.status(500).json({error: err.message});
  }
});

module.exports = router;