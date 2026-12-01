const playContext = require('./play-context');
const runRepository = require('../repositories/run.repository');
const visitRepository = require('../repositories/visit.repository');
const attemptRepository = require('../repositories/attempt.repository');
const rewardRepository = require('../repositories/reward.repository');
const routeRepository = require('../repositories/route.repository');
const locationRepository = require('../repositories/location.repository');
const questionRepository = require('../repositories/question.repository');
const { inTransaction } = require('../repositories/transaction');
const scoring = require('./scoring');
const { notFound, conflict } = require('../errors/app-error');
const { SOCIAL_HALL_NAME } = require('../config/game-rules');

// ---------------------------------------------------------------- moving
// Rules (all from the approved game rules):
//  1. The player's run is ACTIVE and the tournament is running.
//  2. A visit ends only when EVERY question there is answered: no skipping, no leaving early.
//  3. After the first move, a player moves only along a route to a connected location.
//  4. A location already visited stays locked until all eight have been visited once.
async function move(code, locationId, user) {
  const { session, run } = await playContext.load(code, user);
  playContext.assertRunning(session);
  playContext.assertCanPlay(run);

  const location = await locationRepository.findById(locationId);
  if (!location) {
    throw notFound('LOCATION_NOT_FOUND', `No campus location has the id ${locationId}.`);
  }
  const questionCount = await questionRepository.countAtLocation(session.session_id, locationId);
  if (questionCount === 0) {
    throw conflict('NO_QUESTIONS_HERE', `${location.name} has no questions in this game.`);
  }

  return inTransaction(async (t) => {
    const locked = await runRepository.findByIdForUpdate(run.run_id, t);   // one move at a time
    playContext.assertCanPlay(locked);

    const open = await visitRepository.findOpenVisit(locked.run_id, t);
    if (open) {
      throw conflict('VISIT_NOT_FINISHED', 'Answer every question at your current location before you move.');
    }

    const last = await visitRepository.findLastVisit(locked.run_id, t);
    if (last) {
      const connected = last.location_id !== locationId
        && await routeRepository.exists(last.location_id, locationId, t);
      if (!connected) {
        throw conflict('NOT_CONNECTED', `${location.name} is not connected to your current location.`);
      }
    }

    const visited = await visitRepository.visitedLocationIds(locked.run_id, t);
    if (visited.includes(locationId)) {
      const totalLocations = await locationRepository.count();
      if (visited.length < totalLocations) {
        throw conflict('LOCATION_LOCKED', `${location.name} is locked until you have visited all ${totalLocations} locations.`);
      }
    }

    const visit = await visitRepository.create({
      run_id: locked.run_id,
      location_id: locationId,
      visit_number: last ? last.visit_number + 1 : 1,
    }, t);
    return { visit, location, questionCount };
  });
}

// ---------------------------------------------------------------- reading the questions
// Only the location the player stands in, only what is still unanswered, never the correct choice.
async function questionsHere(code, locationId, user) {
  const { session, run } = await playContext.load(code, user);
  playContext.assertRunning(session);
  playContext.assertCanPlay(run);

  const open = await visitRepository.findOpenVisit(run.run_id);
  if (!open || open.location_id !== locationId) {
    throw conflict('NOT_AT_LOCATION', 'You are not at that location. Move there first.');
  }

  const all = await questionRepository.findAllByLocation(session.session_id, locationId);
  const attempts = await attemptRepository.findByVisit(open.location_visit_id);
  const answered = new Set(attempts.map((attempt) => attempt.question_id));
  const remaining = all.filter((question) => !answered.has(question.question_id));
  return { visit: open, total: all.length, remaining };
}

// ---------------------------------------------------------------- answering
// Order of checks: running tournament, seated, run started, not eliminated, at a location,
// the question belongs HERE, not answered yet in this visit. The client sends only the
// question and the choice: the server decides correctness, points and Energy.
async function answer(code, body, user) {
  const { session, run } = await playContext.load(code, user);
  playContext.assertRunning(session);
  playContext.assertCanPlay(run);
  const sessionId = session.session_id;

  return inTransaction(async (t) => {
    // The run row is locked: two answers at once are processed one after the other.
    const locked = await runRepository.findByIdForUpdate(run.run_id, t);
    playContext.assertCanPlay(locked);

    const visit = await visitRepository.findOpenVisit(locked.run_id, t);
    if (!visit) {
      throw conflict('NOT_AT_A_LOCATION', 'Choose a location before you answer.');
    }

    const question = await questionRepository.findInSession(sessionId, body.question_id);
    if (!question) {
      throw notFound('QUESTION_NOT_FOUND', `This game has no question with the id ${body.question_id}.`);
    }
    if (question.location_id !== visit.location_id) {
      throw conflict('QUESTION_NOT_HERE', 'That question belongs to another location.');
    }

    const earlier = await attemptRepository.findByVisit(visit.location_visit_id, t);
    if (earlier.some((attempt) => attempt.question_id === question.question_id)) {
      throw conflict('ALREADY_ANSWERED', 'You already answered this question during this visit.');
    }
    const total = await questionRepository.countAtLocation(sessionId, visit.location_id);

    const isCorrect = scoring.letterOf(body.choice_index) === question.correct_choice;
    let points = scoring.pointsForAnswer(isCorrect);
    let energyDelta = isCorrect ? 0 : -1;

    const answered = earlier.length + 1;
    const visitCompleted = answered === total;
    // Perfect = the visit is complete and EVERY answer in it was correct.
    const perfect = visitCompleted && isCorrect && earlier.every((attempt) => attempt.is_correct);

    let reward = null;
    if (perfect) {
      const location = await locationRepository.findById(visit.location_id);
      if (location.name === SOCIAL_HALL_NAME) {
        const earned = earlier.reduce((sum, attempt) => sum + attempt.points_awarded, 0) + points;
        points += scoring.socialHallBonus(earned);
      }
      const claimed = await rewardRepository.findClaim(locked.run_id, location.location_id, t);
      if (location.energy_reward > 0 && !claimed) {
        await rewardRepository.create({
          run_id: locked.run_id,
          location_id: location.location_id,
          energy_awarded: location.energy_reward,
        }, t);
        energyDelta += location.energy_reward;
        reward = { location: location.name, energy_awarded: location.energy_reward };
      }
    }

    const energy = Math.max(locked.energy + energyDelta, 0);
    const eliminated = energy === 0;
    const accumulated = locked.accumulated_points + points;
    const now = new Date();

    await attemptRepository.create({
      location_visit_id: visit.location_visit_id,
      question_id: question.question_id,
      selected_choice: scoring.letterOf(body.choice_index),
      is_correct: isCorrect,
      points_awarded: points,
      energy_delta: energyDelta,
      answered_at: now,
    }, t);

    const updatedRun = await runRepository.update(locked, {
      energy,
      accumulated_points: accumulated,
      ...(eliminated
        ? { status: 'ELIMINATED', final_score: scoring.finalScore(accumulated, 0, true), ended_at: now }
        : {}),
    }, t);

    if (visitCompleted) {
      await visitRepository.update(visit, { completed_at: now, is_perfect: perfect }, t);
    }

    return {
      correct: isCorrect,
      points_awarded: points,
      energy_delta: energyDelta,
      run: updatedRun,
      visit: {
        visit_number: visit.visit_number,
        location_id: visit.location_id,
        answered,
        total,
        completed: visitCompleted,
        perfect,
      },
      reward,
    };
  });
}

module.exports = { move, questionsHere, answer };
