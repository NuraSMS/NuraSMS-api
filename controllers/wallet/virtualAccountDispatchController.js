const getSettings = require("../../services/admin/getSettings");
const {
  createVirtualAccount: createVirtualAccountPaystack,
  getVirtualAccount: getVirtualAccountPaystack,
} = require("./virtualAccountsController");
const {
  createVirtualAccountNeurapay,
  getVirtualAccountNeurapay,
} = require("./virtualAccountsNeurapayController");

// The frontend always calls the same two endpoints regardless of which
// provider is active platform-wide — this just routes to whichever one is.
const createVirtualAccount = async (req, res) => {
  const { activeFundingProvider } = await getSettings();

  if (activeFundingProvider === "neurapay") {
    return createVirtualAccountNeurapay(req, res);
  }

  return createVirtualAccountPaystack(req, res);
};

const getVirtualAccount = async (req, res) => {
  const { activeFundingProvider } = await getSettings();

  if (activeFundingProvider === "neurapay") {
    return getVirtualAccountNeurapay(req, res);
  }

  return getVirtualAccountPaystack(req, res);
};

module.exports = { createVirtualAccount, getVirtualAccount };
