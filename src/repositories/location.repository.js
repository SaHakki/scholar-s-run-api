const { Location } = require('../models');

function findById(id) {
  return Location.findByPk(id); // a row, or null
}

// Many at once, so a bulk request costs one query and not one per question.
function findByIds(ids) {
  return Location.findAll({ where: { location_id: ids } });
}

module.exports = { findById, findByIds };
