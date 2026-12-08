// UNIT tests of the rule "the tournament ends only when its timer runs out".
jest.mock('../../src/repositories/session.repository', () => ({
  findByIdForUpdate: jest.fn(), update: jest.fn(), findExpiredActiveIds: jest.fn(),
}));
jest.mock('../../src/repositories/run.repository', () => ({ findActiveBySession: jest.fn(), update: jest.fn() }));
jest.mock('../../src/repositories/transaction', () => ({ inTransaction: (work) => work({ LOCK: { UPDATE: 'UPDATE' } }) }));

const sessionRepository = require('../../src/repositories/session.repository');
const runRepository = require('../../src/repositories/run.repository');
const tournament = require('../../src/services/tournament.service');

const past = () => new Date(Date.now() - 60000);
const future = () => new Date(Date.now() + 60000);

beforeEach(() => {
  jest.resetAllMocks();
  sessionRepository.update.mockImplementation(async (session, changes) => Object.assign(session, changes));
  runRepository.update.mockImplementation(async (run, changes) => Object.assign(run, changes));
});

test('a game whose timer has not run out is left alone', async () => {
  const session = { session_id: 1, status: 'ACTIVE', ends_at: future() };

  const result = await tournament.finalizeIfExpired(session);

  expect(result).toBe(session);
  expect(sessionRepository.findByIdForUpdate).not.toHaveBeenCalled();
});

test('a game that is not ACTIVE is never closed', async () => {
  const session = { session_id: 1, status: 'WAITING', ends_at: null };

  await tournament.finalizeIfExpired(session);

  expect(sessionRepository.findByIdForUpdate).not.toHaveBeenCalled();
});

test('an expired game becomes FINISHED and every active run gets its final score', async () => {
  const session = { session_id: 1, status: 'ACTIVE', ends_at: past() };
  sessionRepository.findByIdForUpdate.mockResolvedValue(session);
  runRepository.findActiveBySession.mockResolvedValue([
    { run_id: 1, accumulated_points: 400, energy: 4 },
    { run_id: 2, accumulated_points: 0, energy: 5 },
  ]);

  const result = await tournament.finalizeIfExpired(session);

  expect(result.status).toBe('FINISHED');
  const first = runRepository.update.mock.calls[0][1];
  expect(first.status).toBe('FINISHED');
  expect(first.final_score).toBe(560);                      // 400 x 1.4
  expect(runRepository.update.mock.calls[1][1].final_score).toBe(0);
});

test('if another request already closed the game, nothing is changed twice', async () => {
  const expired = { session_id: 1, status: 'ACTIVE', ends_at: past() };
  sessionRepository.findByIdForUpdate.mockResolvedValue({ session_id: 1, status: 'FINISHED', ends_at: past() });

  await tournament.finalizeIfExpired(expired);

  expect(runRepository.update).not.toHaveBeenCalled();
  expect(sessionRepository.update).not.toHaveBeenCalled();
});

test('finalizeAllExpired closes every game whose time is up and counts them', async () => {
  sessionRepository.findExpiredActiveIds.mockResolvedValue([1, 2]);
  sessionRepository.findByIdForUpdate.mockImplementation(async (id) => ({ session_id: id, status: 'ACTIVE', ends_at: past() }));
  runRepository.findActiveBySession.mockResolvedValue([]);

  const closed = await tournament.finalizeAllExpired();

  expect(closed).toBe(2);
  expect(sessionRepository.update).toHaveBeenCalledTimes(2);
});
