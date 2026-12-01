const { QuestionAttempt } = require('../models');

// Every answer given during one visit.
function findByVisit(visitId, t) {
  return QuestionAttempt.findAll({
    where: { location_visit_id: visitId },
    order: [['question_attempt_id', 'ASC']],
    transaction: t,
  });
}

function create(data, t) {
  return QuestionAttempt.create(data, { transaction: t });
}

module.exports = { findByVisit, create };
