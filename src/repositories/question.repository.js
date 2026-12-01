const { Op, fn, col } = require('sequelize');
const { Question, sequelize } = require('../models');
const { toOffset } = require('../utils/paginate');

// One page of a session's questions, plus how many match in total.
// "sort" is checked against an allow-list by the validator, because a column
// name cannot be sent to the database as a safe parameter.
function findAndCountBySession(sessionId, query = {}) {
  const {
    page,
    limit,
    sort = 'question_id',
    order = 'asc',
    q,
    location_id: locationId,
  } = query;

  const where = { session_id: sessionId };
  if (locationId !== undefined) where.location_id = locationId;

  if (q) {
    const escaped = q.replace(/[\\%_]/g, '\\$&');
    where.question_text = { [Op.iLike]: `%${escaped}%` };
  }

  return Question.findAndCountAll({
    where,
    order: [[sort, order.toUpperCase()], ['question_id', 'ASC']],
    ...toOffset({ page, limit }),
  });
}

function findAllBySession(sessionId) {
  return Question.findAll({
    where: { session_id: sessionId },
    order: [['question_id', 'ASC']],
  });
}

// Looks inside ONE session, so a question id from another game is never found.
function findInSession(sessionId, questionId) {
  return Question.findOne({
    where: { session_id: sessionId, question_id: questionId },
  });
}

// How many questions a location has, optionally not counting one question
// (used when that question is being edited).
function countAtLocation(sessionId, locationId, ignoreQuestionId = null) {
  const where = { session_id: sessionId, location_id: locationId };
  if (ignoreQuestionId !== null) {
    where.question_id = { [Op.ne]: ignoreQuestionId };
  }
  return Question.count({ where });
}

// Every question of one location in this game.
function findAllByLocation(sessionId, locationId) {
  return Question.findAll({
    where: { session_id: sessionId, location_id: locationId },
    order: [['question_id', 'ASC']],
  });
}

// How many questions each location has: [{ location_id, total }, ...]
function countsByLocation(sessionId) {
  return Question.findAll({
    attributes: ['location_id', [fn('COUNT', col('question_id')), 'total']],
    where: { session_id: sessionId },
    group: ['location_id'],
    raw: true,
  });
}

function create(data) {
  return Question.create(data);
}

// All-or-nothing: if one row is refused, none of them is saved.
function createMany(rows) {
  return sequelize.transaction(async (t) => {
    const created = [];
    for (const row of rows) {
      created.push(await Question.create(row, { transaction: t }));
    }
    return created;
  });
}

function update(question, changes) {
  return question.update(changes);
}

function remove(question) {
  return question.destroy();
}

module.exports = {
  findAndCountBySession,
  findAllBySession,
  findInSession,
  countAtLocation,
  findAllByLocation,
  countsByLocation,
  create,
  createMany,
  update,
  remove,
};
