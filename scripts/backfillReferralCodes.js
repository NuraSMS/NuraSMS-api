// One-off migration — run once by hand after deploying the referral feature:
//   node scripts/backfillReferralCodes.js
// Assigns a referral code to every existing user that doesn't have one yet.
require("dotenv").config();
const mongoose = require("mongoose");
const UserModel = require("../models/User");
const { generateUniqueReferralCode } = require("../services/referral/generateReferralCode");

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const usersMissingCode = await UserModel.find({
    $or: [{ referralCode: null }, { referralCode: { $exists: false } }],
  }).select("_id username");

  console.log(`Found ${usersMissingCode.length} user(s) without a referral code.`);

  let updated = 0;

  for (const user of usersMissingCode) {
    const code = await generateUniqueReferralCode();

    await UserModel.updateOne({ _id: user._id }, { $set: { referralCode: code } });

    console.log(`  ${user.username} -> ${code}`);
    updated++;
  }

  console.log(`Done. Assigned referral codes to ${updated} user(s).`);

  await mongoose.disconnect();
};

run().catch((error) => {
  console.error("Backfill failed:", error);
  process.exit(1);
});
