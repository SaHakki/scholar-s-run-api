const { Run, Seat } = require('../models');

function findBySeat(seatId, t) {
  return Run.findOne({ where: { seat_id: seatId }, transaction: t });
}

// Locks the run until the transaction ends: two answers from one player at the
// same instant are handled one after the other, so no points are ever lost.
function findByIdForUpdate(runId, t) {
  return Run.findByPk(runId, { transaction: t, lock: t.LOCK.UPDATE });
}

function findActiveBySession(sessionId, t) {
  return Run.findAll({
    where: { status: 'ACTIVE' },
    include: [{ model: Seat, attributes: [], where: { session_id: sessionId }, required: true }],
    transaction: t,
    lock: { level: t.LOCK.UPDATE, of: Run },
  });
}

function create(data, t) {
  return Run.create(data, { transaction: t });
}

function update(run, changes, t) {
  return run.update(changes, { transaction: t });
}

module.exports = { findBySeat, findByIdForUpdate, findActiveBySession, create, update };
