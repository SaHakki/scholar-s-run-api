const { sequelize } = require('../models');

// Everything inside "work" is saved together or not at all.
// Pass the transaction t to EVERY repository call inside it.
function inTransaction(work) {
  return sequelize.transaction(work);
}

module.exports = { inTransaction };
