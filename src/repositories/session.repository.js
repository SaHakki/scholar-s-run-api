const { Op } = require('sequelize');
const { GameSession } = require('../models');

// Find an active game belonging to a host.
function findActiveByHost(hostId) {
  return GameSession.findOne({
    where: { host_id: hostId, status: 'ACTIVE' },
  });
}

// Find a game by its join code.
function findByCode(code) {
  return GameSession.findOne({ where: { join_code: code } });
}

// Lock the row until the transaction ends.
function findByIdForUpdate(sessionId, t) {
  return GameSession.findByPk(sessionId, {
    transaction: t,
    lock: t.LOCK.UPDATE,
  });
}

// Find games whose shared timer has expired.
async function findExpiredActiveIds() {
  const rows = await GameSession.findAll({
    attributes: ['session_id'],
    where: {
      status: 'ACTIVE',
      ends_at: { [Op.lte]: new Date() },
    },
  });

  return rows.map((row) => row.session_id);
}

function create(data) {
  return GameSession.create(data);
}

function update(session, changes, t) {
  return session.update(changes, { transaction: t });
}

module.exports = {
  findByCode,
  findActiveByHost,
  findByIdForUpdate,
  findExpiredActiveIds,
  create,
  update,
};
