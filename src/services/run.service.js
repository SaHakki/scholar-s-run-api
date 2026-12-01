const playContext = require('./play-context');
const runRepository = require('../repositories/run.repository');
const visitRepository = require('../repositories/visit.repository');
const questionRepository = require('../repositories/question.repository');
const attemptRepository = require('../repositories/attempt.repository');
const locationRepository = require('../repositories/location.repository');
const { conflict } = require('../errors/app-error');
const { STARTING_ENERGY } = require('../config/game-rules');

// A player starts a run once the tournament is ACTIVE: 5 Energy, 0 points.
// Asking again returns the same run (200) instead of failing, so a reconnecting phone is not an error.
async function start(code, user) {
  const { session, seat, run } = await playContext.load(code, user);
  playContext.assertRunning(session);
  if (run) return { run, created: false };

  try {
    const created = await runRepository.create({
      seat_id: seat.seat_id,
      status: 'ACTIVE',
      energy: STARTING_ENERGY,
      accumulated_points: 0,
      started_at: new Date(),
    });
    return { run: created, created: true };
  } catch (error) {
    // Two start requests at the same instant: the other one won. Return its run.
    if (error.name === 'SequelizeUniqueConstraintError') {
      return { run: await runRepository.findBySeat(seat.seat_id), created: false };
    }
    throw error;
  }
}

// Where am I? Lets a client that reconnects pick up exactly where the player left off.
async function mine(code, user) {
  const { session, run } = await playContext.load(code, user);
  if (!run) {
    throw conflict('RUN_NOT_STARTED', 'Start your run first.');
  }
  const open = await visitRepository.findOpenVisit(run.run_id);
  if (!open) return { run, visit: null };

  const location = await locationRepository.findById(open.location_id);
  const attempts = await attemptRepository.findByVisit(open.location_visit_id);
  const total = await questionRepository.countAtLocation(session.session_id, open.location_id);
  return {
    run,
    visit: {
      visit_number: open.visit_number,
      location_id: location.location_id,
      location: location.name,
      answered: attempts.length,
      total,
    },
  };
}

module.exports = { start, mine };
