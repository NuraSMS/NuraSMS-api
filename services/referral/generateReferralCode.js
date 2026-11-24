const UserModel = require("../../models/User");

const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

const randomSuffix = () => {
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return suffix;
};

const generateUniqueReferralCode = async () => {
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = `NXQ${randomSuffix()}`;

    const existing = await UserModel.findOne({ referralCode: candidate }).lean();

    if (!existing) {
      return candidate;
    }
  }

  throw new Error("Unable to generate a unique referral code, please retry");
};

module.exports = { generateUniqueReferralCode };
