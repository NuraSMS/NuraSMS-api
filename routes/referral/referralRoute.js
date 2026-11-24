const express = require("express");
const { getMyReferralInfo } = require("../../controllers/referral/referralController");
const authToken = require("../../middleware/auth");

const router = express.Router();

router.get("/me", authToken, getMyReferralInfo);

module.exports = router;
