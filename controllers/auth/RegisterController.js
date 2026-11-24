const bcrypt = require("bcrypt");
const UserModel = require("../../models/User");
const { generateUniqueReferralCode } = require("../../services/referral/generateReferralCode");
const creditWallet = require("../../services/wallet/creditWallet");

const REFERRAL_REWARD_AMOUNT = 200;

const register = async (req, res) => {
  try {
    let {
      username,
      email,
      password,
      firstName,
      phoneNumber,
      lastName,
      referralCode,
    } = req.body;

    // Validate required fields

    if (!username || !email || !password || !firstName || !lastName || !phoneNumber) {
      return res.status(400).json({
        message: "All fields are required",
      });
    }

    // Normalize input

    username = username.trim().toLowerCase();
    email = email.trim().toLowerCase();
    firstName = firstName.trim();
    lastName = lastName.trim();
    phoneNumber = phoneNumber.trim();
    referralCode = referralCode ? referralCode.trim().toUpperCase() : undefined;

    // Validate username

    if (username.length < 3) {
      return res.status(400).json({
        message: "Username must be at least 3 characters",
      });
    }

    if (!/^[a-z0-9_]+$/.test(username)) {
      return res.status(400).json({
        message:
          "Username can only contain letters, numbers, and underscores",
      });
    }

    // Validate email

    const emailRegex =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email)) {
      return res.status(400).json({
        message: "Invalid email format",
      });
    }

    // Validate password

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters",
      });
    }

    // Check existing user

    const existingUser = await UserModel.findOne({
      $or: [
        { username },
        { email },
        { phoneNumber }
      ],
    }).lean();

    if (existingUser) {
      if (existingUser.username === username) {
        return res.status(409).json({
          message: "Username already exists",
        });
      }

      if (existingUser.email === email) {
        return res.status(409).json({
          message: "Email already exists",
        });
      }
      if (existingUser.phoneNumber === phoneNumber) {
        return res.status(409).json({
          message: "Phone number already exists",
        });
      }
    }

    // Validate referral code, if provided

    let referrer = null;

    if (referralCode) {
      referrer = await UserModel.findOne({ referralCode });

      if (!referrer) {
        return res.status(400).json({
          message: "Invalid referral code",
        });
      }
    }

    // Hash password

    const hashedPassword = await bcrypt.hash(password, 12);

    // Generate this user's own referral code

    const newReferralCode = await generateUniqueReferralCode();

    // Create user

    const user = await UserModel.create({
      username,
      email,
      password: hashedPassword,
      phoneNumber,
      firstName,
      lastName,
      referralCode: newReferralCode,
      referredBy: referrer ? referrer._id : null,
    });

    // Reward the referrer — best-effort, must never block/fail the signup itself

    if (referrer) {
      try {
        await creditWallet({
          userId: referrer._id,
          amount: REFERRAL_REWARD_AMOUNT,
          reference: `REFERRAL-${referrer._id}-${user._id}`,
          source: "REFERRAL",
          meta: {
            service: "referral",
            referredUser: user._id,
            referredUsername: user.username,
          },
        });
      } catch (referralError) {
        console.error("Referral reward error:", referralError);
      }
    }

    return res.status(201).json({
      message: "Registration successful",
      userId: user._id,
      referralCode: user.referralCode,
    });

  } catch (error) {

    // MongoDB duplicate key
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Username or email already exists",
      });
    }

    console.error("Registration error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

module.exports = {
  register,
};