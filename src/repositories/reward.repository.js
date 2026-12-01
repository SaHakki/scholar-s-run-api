const { RewardClaim } = require('../models');

// A run may claim each location's reward only once.
function findClaim(runId, locationId, t) {
  return RewardClaim.findOne({ where: { run_id: runId, location_id: locationId }, transaction: t });
}

function create(data, t) {
  return RewardClaim.create(data, { transaction: t });
}

module.exports = { findClaim, create };
