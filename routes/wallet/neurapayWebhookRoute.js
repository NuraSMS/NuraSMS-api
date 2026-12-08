const express = require("express");
const { handleNeurapayWebhook } = require("../../controllers/wallet/neurapayWebhookController");
const router = express.Router();

// Captures the exact raw bytes of the request body (needed for HMAC signature
// verification — re-stringifying req.body can produce different bytes than
// what NeuraPay actually signed).
const captureRawBody = express.json({
  verify: (req, res, buf) => {
    req.rawBody = buf;
  },
});

router.post("/webhook/neurapay", captureRawBody, handleNeurapayWebhook);

module.exports = router;
