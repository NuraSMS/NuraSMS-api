const crypto = require("crypto");
const VirtualAccountModel = require("../../models/VirtualAccounts");
const creditWallet = require("./creditWallet");

const WEBHOOK_SECRET = process.env.NEURAPAY_WEBHOOK_SECRET;

const processNeurapayEvent = async (req, res) => {
  if (!WEBHOOK_SECRET || WEBHOOK_SECRET === "whsec_REPLACE_ME") {
    console.error(
      "NEURAPAY_WEBHOOK_SECRET is not set to a real value — rejecting all NeuraPay webhooks until it is.",
    );
    return res.status(401).send("Webhook secret not configured");
  }

  const signature = req.headers["x-neurapay-signature"];

  // Signed against the exact raw bytes that were sent, not a re-stringified
  // version of req.body (key ordering/whitespace differences would break the HMAC).
  const rawBody = req.rawBody;

  if (!rawBody) {
    console.error("Missing raw body for NeuraPay signature verification");
    return res.status(400).send("Invalid payload");
  }

  const expectedSignature = crypto
    .createHmac("sha256", WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");

  const isValidSignature =
    signature &&
    signature.length === expectedSignature.length &&
    crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSignature));

  if (!isValidSignature) {
    console.log("Invalid NeuraPay webhook signature");
    return res.status(401).send("Invalid signature");
  }

  const event = req.body;

  if (event.event === "payment.successful") {
    const data = event.data;

    try {
      const accountNumber = data.virtual_account;

      if (!accountNumber) {
        console.log("No virtual account number in this NeuraPay event");
        return res.sendStatus(200);
      }

      const virtualAccount = await VirtualAccountModel.findOne({
        provider: "neurapay",
        "dedicatedAccount.account_number": accountNumber,
      });

      if (!virtualAccount) {
        console.log("NeuraPay virtual account not found", { accountNumber });
        return res.sendStatus(200);
      }

      // NuraSMS absorbs NeuraPay's fee — the user is credited the full amount they
      // sent, not what NeuraPay actually settled after its fee.
      await creditWallet({
        userId: virtualAccount.user,
        amount: data.amount,
        reference: data.reference,
        source: "NEURAPAY",
        meta: {
          fee: data.fees,
          netAmount: data.net_amount,
          providerReference: data.provider_reference,
          bankName: data.bank_name,
          sender: data.sender,
          description: data.description,
        },
      });

      console.log("Wallet credited successfully via NeuraPay");
    } catch (err) {
      if (err.message !== "Duplicate transaction") {
        console.error("NeuraPay funding error:", err);
      } else {
        console.log("Duplicate NeuraPay transaction, ignoring", { reference: data.reference });
      }
    }
  } else {
    console.log("Unhandled NeuraPay event:", event.event);
  }

  return res.sendStatus(200);
};

module.exports = { processNeurapayEvent };
