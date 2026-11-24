const UserModel = require("../../models/User");
const TransactionModel = require("../../models/Transactions");

const getMyReferralInfo = async (req, res) => {
  try {
    const userId = req.user.id;

    const user = await UserModel.findById(userId)
      .select("referralCode referredBy")
      .populate("referredBy", "username");

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const referralTransactions = await TransactionModel.find({
      user: userId,
      type: "credit",
      "meta.service": "referral",
    });

    const totalReferrals = referralTransactions.length;
    const totalEarned = referralTransactions.reduce((sum, tx) => sum + tx.amount, 0);

    return res.status(200).json({
      referralCode: user.referralCode,
      referredBy: user.referredBy?.username || null,
      totalReferrals,
      totalEarned,
    });
  } catch (error) {
    console.error("Get referral info error:", error);

    return res.status(500).json({ message: "Unable to retrieve referral info" });
  }
};

module.exports = { getMyReferralInfo };
