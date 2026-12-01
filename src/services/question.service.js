const sessionRepository = require('../repositories/session.repository');
const locationRepository = require('../repositories/location.repository');
const questionRepository = require('../repositories/question.repository');
const { notFound, forbidden, conflict } = require('../errors/app-error');
const { SOCIAL_HALL_NAME, SOCIAL_HALL_QUESTIONS } = require('../config/game-rules');
const { removeUploaded } = require('../utils/files');

// Rules of the questions module:
//  1. The game named in the URL must exist                      -> 404 SESSION_NOT_FOUND
//  2. Only the host who owns the game may touch its questions   -> 403
//  3. Questions can only change while the game is WAITING       -> 409 SESSION_NOT_EDITABLE
//  4. A question must point to a real location                  -> 404 LOCATION_NOT_FOUND
//  5. A question id must belong to the game in the URL          -> 404 QUESTION_NOT_FOUND
//  6. The Social Hall has exactly 10 questions: never more      -> 409 SOCIAL_HALL_FULL
//  7. The owner is the caller: a client never chooses host_id or session_id.

async function findSessionOrFail(code) {
  const session = await sessionRepository.findByCode(code);
  if (!session) {
    throw notFound('SESSION_NOT_FOUND', `No game has the code ${code}.`);
  }
  return session;
}

function assertOwner(session, user) {
  if (session.host_id !== user.user_id) {
    throw forbidden('This game belongs to another host.');
  }
}

function assertEditable(session) {
  if (session.status !== 'WAITING') {
    throw conflict(
      'SESSION_NOT_EDITABLE',
      'Questions can only be changed while the game is waiting for players.'
    );
  }
}

async function assertLocationExists(locationId) {
  const location = await locationRepository.findById(locationId);
  if (!location) {
    throw notFound('LOCATION_NOT_FOUND', `No campus location has the id ${locationId}.`);
  }
  return location;
}

// "adding" new questions to this location, not counting the question being edited.
async function assertSocialHallRoom(sessionId, location, adding, ignoreQuestionId = null) {
  if (location.name !== SOCIAL_HALL_NAME) return;
  const existing = await questionRepository.countAtLocation(
    sessionId,
    location.location_id,
    ignoreQuestionId
  );
  if (existing + adding > SOCIAL_HALL_QUESTIONS) {
    throw conflict(
      'SOCIAL_HALL_FULL',
      `The Social Hall has exactly ${SOCIAL_HALL_QUESTIONS} questions, so no more can be added.`
    );
  }
}

async function findQuestionOrFail(session, questionId) {
  const question = await questionRepository.findInSession(session.session_id, questionId);
  if (!question) {
    throw notFound('QUESTION_NOT_FOUND', `This game has no question with the id ${questionId}.`);
  }
  return question;
}

async function list(code, user, query) {
  const session = await findSessionOrFail(code);
  assertOwner(session, user);
  return questionRepository.findAndCountBySession(session.session_id, query);
}

async function get(code, questionId, user) {
  const session = await findSessionOrFail(code);
  assertOwner(session, user);
  return findQuestionOrFail(session, questionId);
}

async function create(code, data, user) {
  const session = await findSessionOrFail(code);
  assertOwner(session, user);
  assertEditable(session);
  const location = await assertLocationExists(data.location_id);
  await assertSocialHallRoom(session.session_id, location, 1);
  return questionRepository.create({ ...data, session_id: session.session_id });
}

// Many questions, saved all-or-nothing. Every check runs BEFORE anything is saved.
async function createMany(code, items, user) {
  const session = await findSessionOrFail(code);
  assertOwner(session, user);
  assertEditable(session);

  const locationIds = [...new Set(items.map((item) => item.location_id))];
  const locations = await locationRepository.findByIds(locationIds);
  const byId = new Map(locations.map((location) => [location.location_id, location]));
  const missing = locationIds.find((id) => !byId.has(id));
  if (missing !== undefined) {
    throw notFound('LOCATION_NOT_FOUND', `No campus location has the id ${missing}.`);
  }

  for (const locationId of locationIds) {
    const inBatch = items.filter((item) => item.location_id === locationId).length;
    await assertSocialHallRoom(session.session_id, byId.get(locationId), inBatch);
  }

  const rows = items.map((item) => ({
    session_id: session.session_id,
    location_id: item.location_id,
    question_text: item.question_text,
    choice_a: item.choice_a,
    choice_b: item.choice_b,
    choice_c: item.choice_c,
    choice_d: item.choice_d,
    correct_choice: item.correct_choice,
  }));
  return questionRepository.createMany(rows);
}

async function update(code, questionId, changes, user) {
  const session = await findSessionOrFail(code);
  assertOwner(session, user);
  assertEditable(session);
  const question = await findQuestionOrFail(session, questionId);
  if (changes.location_id !== undefined) {
    const location = await assertLocationExists(changes.location_id);
    await assertSocialHallRoom(session.session_id, location, 1, question.question_id);
  }
  return questionRepository.update(question, changes);
}

async function remove(code, questionId, user) {
  const session = await findSessionOrFail(code);
  assertOwner(session, user);
  assertEditable(session);
  const question = await findQuestionOrFail(session, questionId);
  await questionRepository.remove(question);
  await removeUploaded(question.picture);
}

// "file" is what multer saved. The service only keeps the URL path of the file.
async function setPicture(code, questionId, file, user) {
  const session = await findSessionOrFail(code);
  assertOwner(session, user);
  assertEditable(session);
  const question = await findQuestionOrFail(session, questionId);
  const oldPicture = question.picture;
  const updated = await questionRepository.update(question, {
    picture: `/uploads/pictures/${file.filename}`,
  });
  await removeUploaded(oldPicture);
  return updated;
}

module.exports = { list, get, create, createMany, update, remove, setPicture };
