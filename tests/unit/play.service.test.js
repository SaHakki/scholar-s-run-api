// UNIT tests of the gameplay rules: moving, and answering. Every repository is replaced
// with jest.mock, so these tests check the RULES in play.service and nothing else.
jest.mock('../../src/services/session.service', () => ({ findFresh: jest.fn() }));
jest.mock('../../src/repositories/player.repository', () => ({ findSeat: jest.fn() }));
jest.mock('../../src/repositories/run.repository', () => ({ findBySeat: jest.fn(), findByIdForUpdate: jest.fn(), update: jest.fn() }));
jest.mock('../../src/repositories/visit.repository', () => ({
  findOpenVisit: jest.fn(), findLastVisit: jest.fn(), visitedLocationIds: jest.fn(), create: jest.fn(), update: jest.fn(),
}));
jest.mock('../../src/repositories/attempt.repository', () => ({ findByVisit: jest.fn(), create: jest.fn() }));
jest.mock('../../src/repositories/reward.repository', () => ({ findClaim: jest.fn(), create: jest.fn() }));
jest.mock('../../src/repositories/route.repository', () => ({ exists: jest.fn() }));
jest.mock('../../src/repositories/location.repository', () => ({ findById: jest.fn(), count: jest.fn() }));
jest.mock('../../src/repositories/question.repository', () => ({
  findInSession: jest.fn(), countAtLocation: jest.fn(), findAllByLocation: jest.fn(),
}));
jest.mock('../../src/repositories/transaction', () => ({ inTransaction: (work) => work({ LOCK: { UPDATE: 'UPDATE' } }) }));

const sessionService = require('../../src/services/session.service');
const playerRepository = require('../../src/repositories/player.repository');
const runRepository = require('../../src/repositories/run.repository');
const visitRepository = require('../../src/repositories/visit.repository');
const attemptRepository = require('../../src/repositories/attempt.repository');
const rewardRepository = require('../../src/repositories/reward.repository');
const routeRepository = require('../../src/repositories/route.repository');
const locationRepository = require('../../src/repositories/location.repository');
const questionRepository = require('../../src/repositories/question.repository');
const play = require('../../src/services/play.service');

const user = { user_id: 1, role: 'PLAYER' };
const CODE = '472916';
const CLINIC = { location_id: 3, name: 'The Clinic', energy_reward: 1 };
const SOCIAL_HALL = { location_id: 5, name: 'The Social Hall', energy_reward: 0 };

// Builds a world where the player stands in a visit and everything is allowed,
// then lets each test change only the part it is about. Returns the run row.
function setup(options = {}) {
  const {
    session = { session_id: 1, status: 'ACTIVE' },
    seat = { seat_id: 11 },
    run = {},
    openVisit = null,
    lastVisit = null,
    visited = [],
    attempts = [],
    question,
    location = CLINIC,
    claimed = null,
    total = 1,
    connected = true,
    locationCount = 8,
  } = options;
  const runRow = { run_id: 1, status: 'ACTIVE', energy: 5, accumulated_points: 0, ...run };

  sessionService.findFresh.mockResolvedValue(session);
  playerRepository.findSeat.mockResolvedValue(seat);
  runRepository.findBySeat.mockResolvedValue(runRow);
  runRepository.findByIdForUpdate.mockResolvedValue(runRow);
  runRepository.update.mockImplementation(async (row, changes) => Object.assign(row, changes));
  visitRepository.findOpenVisit.mockResolvedValue(openVisit);
  visitRepository.findLastVisit.mockResolvedValue(lastVisit);
  visitRepository.visitedLocationIds.mockResolvedValue(visited);
  visitRepository.create.mockImplementation(async (data) => ({ ...data }));
  visitRepository.update.mockResolvedValue({});
  attemptRepository.findByVisit.mockResolvedValue(attempts);
  attemptRepository.create.mockResolvedValue({});
  rewardRepository.findClaim.mockResolvedValue(claimed);
  rewardRepository.create.mockResolvedValue({});
  routeRepository.exists.mockResolvedValue(connected);
  locationRepository.findById.mockResolvedValue(location);
  locationRepository.count.mockResolvedValue(locationCount);
  questionRepository.findInSession.mockResolvedValue(question);
  questionRepository.countAtLocation.mockResolvedValue(total);
  return runRow;
}

beforeEach(() => jest.resetAllMocks());

describe('moving', () => {
  test('the first move can go to any location and starts visit number 1', async () => {
    setup();

    const result = await play.move(CODE, 3, user);

    expect(result.visit.visit_number).toBe(1);
    expect(visitRepository.create.mock.calls[0][0].location_id).toBe(3);
  });

  test('a player cannot leave a location with unanswered questions', async () => {
    setup({ openVisit: { location_visit_id: 9, location_id: 3 } });

    await expect(play.move(CODE, 5, user)).rejects.toMatchObject({ status: 409, code: 'VISIT_NOT_FINISHED' });
    expect(visitRepository.create).not.toHaveBeenCalled();
  });

  test('a player can only move to a connected location', async () => {
    setup({ lastVisit: { location_id: 3, visit_number: 1 }, connected: false });

    await expect(play.move(CODE, 7, user)).rejects.toMatchObject({ status: 409, code: 'NOT_CONNECTED' });
  });

  test('a visited location stays locked until all eight have been visited', async () => {
    setup({ lastVisit: { location_id: 5, visit_number: 2 }, visited: [3, 5], locationCount: 8 });

    await expect(play.move(CODE, 3, user)).rejects.toMatchObject({ status: 409, code: 'LOCATION_LOCKED' });
  });

  test('once all eight are visited, a revisit is allowed and gets the next visit number', async () => {
    setup({ lastVisit: { location_id: 5, visit_number: 8 }, visited: [1, 2, 3, 4, 5, 6, 7, 8], locationCount: 8 });

    const result = await play.move(CODE, 3, user);

    expect(result.visit.visit_number).toBe(9);
  });

  test('an eliminated player cannot move', async () => {
    setup({ run: { status: 'ELIMINATED' } });

    await expect(play.move(CODE, 3, user)).rejects.toMatchObject({ status: 409, code: 'PLAYER_ELIMINATED' });
  });

  test('nobody moves before the tournament starts or after it ended', async () => {
    setup({ session: { session_id: 1, status: 'WAITING' } });
    await expect(play.move(CODE, 3, user)).rejects.toMatchObject({ code: 'SESSION_NOT_ACTIVE' });

    setup({ session: { session_id: 1, status: 'FINISHED' } });
    await expect(play.move(CODE, 3, user)).rejects.toMatchObject({ code: 'SESSION_ENDED' });
  });

  test('a player without a seat is refused', async () => {
    setup({ seat: null });

    await expect(play.move(CODE, 3, user)).rejects.toMatchObject({ status: 403 });
    expect(visitRepository.create).not.toHaveBeenCalled();
  });
});

describe('answering', () => {
  const visit = { location_visit_id: 9, run_id: 1, location_id: 3, visit_number: 1 };
  const question = { question_id: 5, location_id: 3, correct_choice: 'B' };

  test('a correct answer is worth 20 points and costs no Energy', async () => {
    setup({ openVisit: visit, question, total: 2 });

    const result = await play.answer(CODE, { question_id: 5, choice_index: 1 }, user);

    expect(result.correct).toBe(true);
    expect(result.points_awarded).toBe(20);
    expect(result.run.energy).toBe(5);
    expect(result.visit.completed).toBe(false);
  });

  test('a wrong answer is worth nothing and costs 1 Energy', async () => {
    setup({ openVisit: visit, question, total: 2 });

    const result = await play.answer(CODE, { question_id: 5, choice_index: 0 }, user);

    expect(result.correct).toBe(false);
    expect(result.points_awarded).toBe(0);
    expect(result.run.energy).toBe(4);
  });

  test('losing the last Energy eliminates the player, who keeps the points without any multiplier', async () => {
    setup({ openVisit: visit, question, total: 2, run: { energy: 1, accumulated_points: 60 } });

    const result = await play.answer(CODE, { question_id: 5, choice_index: 0 }, user);

    expect(result.run.status).toBe('ELIMINATED');
    expect(result.run.energy).toBe(0);
    expect(result.run.final_score).toBe(60);
  });

  test('a perfect Clinic visit gives +1 Energy once', async () => {
    setup({ openVisit: visit, question, total: 1, location: CLINIC });

    const result = await play.answer(CODE, { question_id: 5, choice_index: 1 }, user);

    expect(result.visit.perfect).toBe(true);
    expect(result.run.energy).toBe(6);
    expect(result.reward).toEqual({ location: 'The Clinic', energy_awarded: 1 });
    expect(rewardRepository.create.mock.calls[0][0]).toMatchObject({ run_id: 1, location_id: 3, energy_awarded: 1 });
  });

  test('a reward already claimed in this run is not given again', async () => {
    setup({ openVisit: visit, question, total: 1, location: CLINIC, claimed: { reward_claim_id: 1 } });

    const result = await play.answer(CODE, { question_id: 5, choice_index: 1 }, user);

    expect(result.visit.perfect).toBe(true);
    expect(result.run.energy).toBe(5);
    expect(result.reward).toBeNull();
    expect(rewardRepository.create).not.toHaveBeenCalled();
  });

  test('a visit with a wrong answer is not perfect and earns no reward', async () => {
    const earlier = [{ question_id: 4, is_correct: false, points_awarded: 0 }];
    setup({ openVisit: visit, question, total: 2, location: CLINIC, attempts: earlier });

    const result = await play.answer(CODE, { question_id: 5, choice_index: 1 }, user);

    expect(result.visit.completed).toBe(true);
    expect(result.visit.perfect).toBe(false);
    expect(result.reward).toBeNull();
  });

  test('a perfect Social Hall turns 200 points into 500', async () => {
    const hallVisit = { location_visit_id: 9, run_id: 1, location_id: 5, visit_number: 2 };
    const hallQuestion = { question_id: 50, location_id: 5, correct_choice: 'B' };
    const nine = Array.from({ length: 9 }, (_, i) => ({ question_id: 41 + i, is_correct: true, points_awarded: 20 }));
    setup({
      openVisit: hallVisit, question: hallQuestion, total: 10, location: SOCIAL_HALL, attempts: nine,
      run: { accumulated_points: 180 },
    });

    const result = await play.answer(CODE, { question_id: 50, choice_index: 1 }, user);

    expect(result.points_awarded).toBe(320);               // 20 for the answer + the 300 bonus
    expect(result.run.accumulated_points).toBe(500);       // 200 earned x 2.5
    expect(result.reward).toBeNull();
  });

  test('the same question cannot be answered twice in one visit', async () => {
    setup({ openVisit: visit, question, total: 2, attempts: [{ question_id: 5, is_correct: true, points_awarded: 20 }] });

    await expect(play.answer(CODE, { question_id: 5, choice_index: 1 }, user)).rejects.toMatchObject({ status: 409, code: 'ALREADY_ANSWERED' });
    expect(attemptRepository.create).not.toHaveBeenCalled();
  });

  test('a question from another location is refused', async () => {
    setup({ openVisit: visit, question: { question_id: 6, location_id: 4, correct_choice: 'B' } });

    await expect(play.answer(CODE, { question_id: 6, choice_index: 1 }, user)).rejects.toMatchObject({ code: 'QUESTION_NOT_HERE' });
  });

  test('a player who has not chosen a location cannot answer', async () => {
    setup({ openVisit: null, question });

    await expect(play.answer(CODE, { question_id: 5, choice_index: 1 }, user)).rejects.toMatchObject({ code: 'NOT_AT_A_LOCATION' });
  });

  test('an eliminated player is stopped before anything is read or written', async () => {
    setup({ run: { status: 'ELIMINATED' }, openVisit: visit, question });

    await expect(play.answer(CODE, { question_id: 5, choice_index: 1 }, user)).rejects.toMatchObject({ code: 'PLAYER_ELIMINATED' });
    expect(visitRepository.findOpenVisit).not.toHaveBeenCalled();
    expect(attemptRepository.create).not.toHaveBeenCalled();
  });
});
