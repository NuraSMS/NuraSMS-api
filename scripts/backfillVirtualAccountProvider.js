// One-off migration — run once by hand after deploying NeuraPay support:
//   node scripts/backfillVirtualAccountProvider.js
// Sets provider: "paystack" on every existing VirtualAccount doc that predates that field,
// so old records keep matching correctly in queries that filter by provider.
require("dotenv").config();
const mongoose = require("mongoose");
const VirtualAccountModel = require("../models/VirtualAccounts");

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const result = await VirtualAccountModel.updateMany(
    { provider: { $exists: false } },
    { $set: { provider: "paystack" } },
  );

  console.log(`Backfilled provider on ${result.modifiedCount} virtual account(s).`);

  await mongoose.disconnect();
};

run().catch((error) => {
  console.error("Backfill failed:", error);
  process.exit(1);
});
