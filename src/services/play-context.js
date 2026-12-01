const sessionService = require('./session.service');
const playerRepository = require('../repositories/player.repository');
const runRepository = require('../repositories/run.repository');
const { forbidden, conflict } = require('../errors/app-error');

// Who is calling, in which game, and what is their run? The same first steps for
// every gameplay endpoint, so they live in ONE place.
async function load(code, user) {
  const session = await sessionService.findFresh(code);
  const seat = await playerRepository.findSeat(session.session_id, user.user_id);
  if (!seat) {
    throw forbidden('You are not seated in this game.');
  }
  const run = await runRepository.findBySeat(seat.seat_id);
  return { session, seat, run };
}

function assertRunning(session) {
  if (session.status === 'FINISHED') {
    throw conflict('SESSION_ENDED', 'The tournament has ended.');
  }
  if (session.status !== 'ACTIVE') {
    throw conflict('SESSION_NOT_ACTIVE', 'The tournament has not started yet.');
  }
}

function assertCanPlay(run) {
  if (!run) {
    throw conflict('RUN_NOT_STARTED', 'Start your run first.');
  }
  if (run.status === 'ELIMINATED') {
    throw conflict('PLAYER_ELIMINATED', 'You have been eliminated and cannot play any more.');
  }
}

module.exports = { load, assertRunning, assertCanPlay };
