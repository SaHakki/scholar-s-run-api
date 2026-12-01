const { LocationRoute } = require('../models');

// Is there a road from one location to another? Routes are stored in both directions.
async function exists(fromLocationId, toLocationId, t) {
  const found = await LocationRoute.count({
    where: { from_location_id: fromLocationId, to_location_id: toLocationId },
    transaction: t,
  });
  return found > 0;
}

module.exports = { exists };
