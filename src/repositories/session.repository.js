const { GameSession } = require('../models');

// A row, or null.
function findActiveByHost(hostId) {
  return GameSession.findOne({
    where: {
      host_id: hostId,
      status: 'ACTIVE',
    },
  });
}

function findByCode(code) {
  return GameSession.findOne({ where: { join_code: code } });
}

function create(data) {
  return GameSession.create(data);
}

function update(session, changes) {
  return session.update(changes);
}

module.exports = {
  findByCode,
  findActiveByHost,
  create,
  update,
};