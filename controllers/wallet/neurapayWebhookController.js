const { processNeurapayEvent } = require("../../services/wallet/neurapayEvents");

const handleNeurapayWebhook = async (req, res) => {
  try {
    await processNeurapayEvent(req, res);
  } catch (err) {
    console.error(err);
    res.sendStatus(500);
  }
};

module.exports = { handleNeurapayWebhook };
