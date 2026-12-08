const axios = require("axios");

const neurapayApi = axios.create({
  baseURL: "https://neurapay.com.ng/api/v1",
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
    Authorization: `Bearer ${process.env.NEURAPAY_SECRET_KEY}`,
    "X-Business-Id": process.env.NEURAPAY_BUSINESS_ID,
  },
});

module.exports = neurapayApi;
