const sessionRepository = require('../repositories/session.repository');
const playerRepository = require('../repositories/player.repository');
const questionRepository = require('../repositories/question.repository');
const locationRepository = require('../repositories/location.repository');
const tournamentService = require('./tournament.service');
const { notFound, forbidden, conflict } = require('../errors/app-error');
const { constraintOf } = require('../errors/db-errors');
const gameInfo = require('../config/game-info');
const {
  SOCIAL_HALL_NAME,
  SOCIAL_HALL_QUESTIONS,
} = require('../config/game-rules');

// Hub Contract rule 5: six digits, never starting with 0.
function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function findOrFail(code) {
  const session = await sessionRepository.findByCode(code);

  if (!session) {
    throw notFound('SESSION_NOT_FOUND', `No game has the code ${code}.`);
  }

  return session;
}

// If the timer has expired, close the game before returning it.
async function findFresh(code) {
  return tournamentService.finalizeIfExpired(await findOrFail(code));
}

// Hosts may create multiple games, including while another game is active.
async function create(user, options = {}) {
  const duration = options.duration_seconds;

  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      return await sessionRepository.create({
        host_id: user.user_id,
        join_code: randomCode(),
        status: 'WAITING',
        ...(duration !== undefined ? { duration_seconds: duration } : {}),
      });
    } catch (error) {
      if (constraintOf(error) !== 'game_sessions_join_code_key') {
        throw error;
      }
    }
  }

  throw new Error('Could not find a free join code after 5 attempts.');
}

function get(code) {
  return findFresh(code);
}

// Only the host who owns the game may retrieve questions with correct answers.
async function getWithQuestions(code, user) {
  const session = await findFresh(code);

  if (user.role !== 'HOST' || session.host_id !== user.user_id) {
    throw forbidden('Only the host of this game may include its questions.');
  }

  const questions = await questionRepository.findAllBySession(session.session_id);
  return { session, questions };
}

// Every location needs questions; the Social Hall needs exactly 10.
async function assertQuestionsReady(sessionId) {
  const [locations, counts] = await Promise.all([
    locationRepository.findAll(),
    questionRepository.countsByLocation(sessionId),
  ]);

  const countOf = new Map(
    counts.map((row) => [Number(row.location_id), Number(row.total)])
  );

  const problems = [];

  for (const location of locations) {
    const have = countOf.get(location.location_id) || 0;

    if (location.name === SOCIAL_HALL_NAME) {
      if (have !== SOCIAL_HALL_QUESTIONS) {
        problems.push(
          `${location.name} needs exactly ${SOCIAL_HALL_QUESTIONS} questions (it has ${have})`
        );
      }
    } else if (have === 0) {
      problems.push(`${location.name} needs at least 1 question`);
    }
  }

  if (problems.length > 0) {
    throw conflict(
      'QUESTIONS_INCOMPLETE',
      `${problems.join('; ')}.`
    );
  }
}

// Only the host can start the game. The timer ends it automatically.
async function changeStatus(code, status, user) {
  const session = await findOrFail(code);

  if (session.host_id !== user.user_id) {
    throw forbidden('This game belongs to another host.');
  }

  if (status !== 'ACTIVE' || session.status !== 'WAITING') {
    throw conflict(
      'INVALID_STATUS_CHANGE',
      `A ${session.status} game cannot be started.`
    );
  }

  const seated = await playerRepository.countBySession(session.session_id);

  if (seated < gameInfo.min_players) {
    throw conflict(
      'NOT_ENOUGH_PLAYERS',
      `At least ${gameInfo.min_players} players must join before the game can start.`
    );
  }

  await assertQuestionsReady(session.session_id);

  const now = new Date();

  return sessionRepository.update(session, {
    status: 'ACTIVE',
    started_at: now,
    ends_at: new Date(now.getTime() + session.duration_seconds * 1000),
  });
}

module.exports = {
  findOrFail,
  findFresh,
  create,
  get,
  getWithQuestions,
  changeStatus,
};
