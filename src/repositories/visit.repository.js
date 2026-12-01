const { LocationVisit } = require('../models');

// The visit the player is in right now: entered, not yet completed.
function findOpenVisit(runId, t) {
  return LocationVisit.findOne({ where: { run_id: runId, completed_at: null }, transaction: t });
}

function findLastVisit(runId, t) {
  return LocationVisit.findOne({
    where: { run_id: runId },
    order: [['visit_number', 'DESC']],
    transaction: t,
  });
}

async function visitedLocationIds(runId, t) {
  const rows = await LocationVisit.findAll({
    attributes: ['location_id'],
    where: { run_id: runId },
    group: ['location_id'],
    raw: true,
    transaction: t,
  });
  return rows.map((row) => row.location_id);
}

function create(data, t) {
  return LocationVisit.create(data, { transaction: t });
}

function update(visit, changes, t) {
  return visit.update(changes, { transaction: t });
}

module.exports = { findOpenVisit, findLastVisit, visitedLocationIds, create, update };
