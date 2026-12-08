// UNIT tests of the rules for starting a game.
jest.mock('../../src/repositories/session.repository', () => ({ findByCode: jest.fn(), create: jest.fn(), update: jest.fn() }));
jest.mock('../../src/repositories/player.repository', () => ({ countBySession: jest.fn() }));
jest.mock('../../src/repositories/question.repository', () => ({ countsByLocation: jest.fn(), findAllBySession: jest.fn() }));
jest.mock('../../src/repositories/location.repository', () => ({ findAll: jest.fn() }));
jest.mock('../../src/services/tournament.service', () => ({ finalizeIfExpired: jest.fn() }));

const sessionRepository = require('../../src/repositories/session.repository');
const playerRepository = require('../../src/repositories/player.repository');
const questionRepository = require('../../src/repositories/question.repository');
const locationRepository = require('../../src/repositories/location.repository');
const sessionService = require('../../src/services/session.service');

const host = { user_id: 1, role: 'HOST' };
const names = ['Admin Building', 'Manggahan', 'The Clinic', 'The Library', 'The Social Hall', 'ICT Building', 'BME Building', 'CICT Building'];
const locations = names.map((name, i) => ({ location_id: i + 1, name }));
// every location has 1 question, the Social Hall (id 5) has `socialHall`
const counts = (socialHall) => locations.map((l) => ({ location_id: l.location_id, total: l.location_id === 5 ? socialHall : 1 }));

beforeEach(() => {
  jest.resetAllMocks();
  locationRepository.findAll.mockResolvedValue(locations);
  sessionRepository.update.mockImplementation(async (session, changes) => Object.assign(session, changes));
});

describe('starting a game', () => {
  test('only the host who owns the game may start it', async () => {
    sessionRepository.findByCode.mockResolvedValue({ session_id: 1, host_id: 2, status: 'WAITING' });

    await expect(sessionService.changeStatus('472916', 'ACTIVE', host)).rejects.toMatchObject({ status: 403 });
  });

  test('a game that is not waiting cannot be started again', async () => {
    sessionRepository.findByCode.mockResolvedValue({ session_id: 1, host_id: 1, status: 'ACTIVE' });

    await expect(sessionService.changeStatus('472916', 'ACTIVE', host)).rejects.toMatchObject({ status: 409, code: 'INVALID_STATUS_CHANGE' });
  });

  test('it needs at least two players', async () => {
    sessionRepository.findByCode.mockResolvedValue({ session_id: 1, host_id: 1, status: 'WAITING' });
    playerRepository.countBySession.mockResolvedValue(1);

    await expect(sessionService.changeStatus('472916', 'ACTIVE', host)).rejects.toMatchObject({ status: 409, code: 'NOT_ENOUGH_PLAYERS' });
    expect(sessionRepository.update).not.toHaveBeenCalled();
  });

  test('the Social Hall needs exactly 10 questions', async () => {
    sessionRepository.findByCode.mockResolvedValue({ session_id: 1, host_id: 1, status: 'WAITING' });
    playerRepository.countBySession.mockResolvedValue(2);
    questionRepository.countsByLocation.mockResolvedValue(counts(9));

    const error = await sessionService.changeStatus('472916', 'ACTIVE', host).catch((e) => e);

    expect(error.code).toBe('QUESTIONS_INCOMPLETE');
    expect(error.message).toMatch(/The Social Hall/);
  });

  test('a location with no question blocks the start', async () => {
    sessionRepository.findByCode.mockResolvedValue({ session_id: 1, host_id: 1, status: 'WAITING' });
    playerRepository.countBySession.mockResolvedValue(2);
    questionRepository.countsByLocation.mockResolvedValue(counts(10).filter((row) => row.location_id !== 2));

    const error = await sessionService.changeStatus('472916', 'ACTIVE', host).catch((e) => e);

    expect(error.code).toBe('QUESTIONS_INCOMPLETE');
    expect(error.message).toMatch(/Manggahan/);
  });

  test('a ready game starts and gets a timer of its duration', async () => {
    sessionRepository.findByCode.mockResolvedValue({ session_id: 1, host_id: 1, status: 'WAITING', duration_seconds: 720 });
    playerRepository.countBySession.mockResolvedValue(2);
    questionRepository.countsByLocation.mockResolvedValue(counts(10));

    const started = await sessionService.changeStatus('472916', 'ACTIVE', host);

    expect(started.status).toBe('ACTIVE');
    expect(new Date(started.ends_at).getTime() - new Date(started.started_at).getTime()).toBe(720 * 1000);
  });
});

describe('creating a game', () => {
  test('the server makes a six-digit code that does not start with 0, and the game waits', async () => {
    sessionRepository.create.mockImplementation(async (data) => data);

    const session = await sessionService.create(host);

    expect(session.join_code).toMatch(/^[1-9][0-9]{5}$/);
    expect(session.status).toBe('WAITING');
    expect(session.host_id).toBe(1);
    expect(session).not.toHaveProperty('duration_seconds');     // the database default of 720 applies
  });

  test('a shorter duration is passed on when the host asks for one', async () => {
    sessionRepository.create.mockImplementation(async (data) => data);

    const session = await sessionService.create(host, { duration_seconds: 20 });

    expect(session.duration_seconds).toBe(20);
  });
});
