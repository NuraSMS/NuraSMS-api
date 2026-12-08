const neurapayApi = require("../../config/neurapay");
const VirtualAccountModel = require("../../models/VirtualAccounts");
const getSettings = require("../admin/getSettings");

const genVirtualAccountNeurapay = async (user) => {
  try {
    if (!user.email) {
      throw new Error("User email is missing");
    }

    const customerName = `${user.firstName} ${user.lastName}`.trim();

    if (!customerName) {
      throw new Error("User name is missing");
    }

    const settings = await getSettings();
    const reference = `NEURAPAY-VA-${user._id}-${Date.now()}`;

    console.log("Creating NeuraPay virtual account for:", {
      email: user.email,
      customerName,
      userId: user._id,
      channel: settings.neurapayChannel,
    });

    const response = await neurapayApi.post("/virtual-accounts", {
      customer_name: customerName,
      customer_email: user.email.trim().toLowerCase(),
      provider_channel: settings.neurapayChannel,
      reference,
    });

    const accountData = response.data.data;

    console.log("NeuraPay response:", accountData);

    // NeuraPay responds synchronously with the account — no "assigned" webhook to wait for,
    // so the record is saved here directly rather than from a webhook handler.
    const virtualAccount = await VirtualAccountModel.findOneAndUpdate(
      { user: user._id, provider: "neurapay" },
      {
        $set: {
          user: user._id,
          provider: "neurapay",
          customer: {
            name: accountData.customer_name,
            email: accountData.customer_email,
          },
          dedicatedAccount: accountData,
        },
      },
      { upsert: true, new: true },
    );

    return virtualAccount;
  } catch (err) {
    console.error(
      "NeuraPay virtual account error:",
      err.response?.data || err.message,
    );

    throw err;
  }
};

module.exports = genVirtualAccountNeurapay;
