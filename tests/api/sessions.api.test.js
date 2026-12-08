// HTTP tests of creating, joining and starting a game.
const { app, request, bearer, newPlayer, seventeenQuestions } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

jest.setTimeout(30000);
afterAll(() => sequelize.close());

const BASE = '/api/v1';
let host;
let otherHost;

beforeAll(async () => {
  host = await bearer('2099-1001');
  otherHost = await bearer('2099-1006');
});

const createGame = async (body) => request(app).post(`${BASE}/sessions`).set('Authorization', host).send(body);
const join = (code, player, nickname) =>
  request(app).post(`${BASE}/sessions/${code}/players`).set('Authorization', player.auth).send({ nickname });

describe('creating a game', () => {
  test('a host gets a six-digit code, a waiting game and the default 12 minutes', async () => {
    const res = await createGame();
    expect(res.status).toBe(201);
    expect(res.body.code).toMatch(/^[1-9][0-9]{5}$/);
    expect(res.body.status).toBe('WAITING');
    expect(res.body.duration_seconds).toBe(720);
  });

  test('a shorter duration is accepted, one outside 5 to 720 seconds is refused', async () => {
    expect((await createGame({ duration_seconds: 20 })).body.duration_seconds).toBe(20);
    expect((await createGame({ duration_seconds: 2 })).status).toBe(400);
    expect((await createGame({ duration_seconds: 5000 })).status).toBe(400);
  });

  test('a player cannot create a game: 403, and no token: 401', async () => {
    const player = await newPlayer('2091');
    expect((await request(app).post(`${BASE}/sessions`).set('Authorization', player.auth)).status).toBe(403);
    expect((await request(app).post(`${BASE}/sessions`)).status).toBe(401);
  });
});

describe('reading a game', () => {
  test('GET /sessions/:code answers 200, an unknown code 404, a bad code 400', async () => {
    const { body } = await createGame();
    expect((await request(app).get(`${BASE}/sessions/${body.code}`).set('Authorization', host)).status).toBe(200);
    expect((await request(app).get(`${BASE}/sessions/999999`).set('Authorization', host)).status).toBe(404);
    expect((await request(app).get(`${BASE}/sessions/12345`).set('Authorization', host)).status).toBe(400);
  });
});

describe('joining', () => {
  test('the first join answers 201, joining again answers 200 with the same seat', async () => {
    const { body } = await createGame();
    const player = await newPlayer('2091');

    const first = await join(body.code, player, 'Scholar One');
    expect(first.status).toBe(201);
    expect(first.body.rejoined).toBe(false);

    const again = await join(body.code, player, 'Some Other Name');
    expect(again.status).toBe(200);
    expect(again.body.rejoined).toBe(true);
    expect(again.body.seat_id).toBe(first.body.seat_id);
    expect(again.body.nickname).toBe('Scholar One');
  });

  test('a nickname already used in the game answers 409', async () => {
    const { body } = await createGame();
    await join(body.code, await newPlayer('2091'), 'Same Name');

    const res = await join(body.code, await newPlayer('2091'), 'Same Name');
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NICKNAME_TAKEN');
  });

  test('the player list shows nicknames and no personal data', async () => {
    const { body } = await createGame();
    await join(body.code, await newPlayer('2091'), 'Listed Player');

    const res = await request(app).get(`${BASE}/sessions/${body.code}/players`).set('Authorization', host);
    expect(res.status).toBe(200);
    expect(res.body[0].nickname).toBe('Listed Player');
    expect(JSON.stringify(res.body)).not.toMatch(/school_id|email|full_name/);
  });
});

describe('starting', () => {
  test('a game cannot start with fewer than 2 players', async () => {
    const { body } = await createGame();
    await join(body.code, await newPlayer('2091'), 'Only One');

    const res = await request(app).patch(`${BASE}/sessions/${body.code}`).set('Authorization', host).send({ status: 'ACTIVE' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NOT_ENOUGH_PLAYERS');
  });

  test('a game cannot start before every location has questions', async () => {
    const { body } = await createGame();
    await join(body.code, await newPlayer('2091'), 'Player One');
    await join(body.code, await newPlayer('2091'), 'Player Two');

    const res = await request(app).patch(`${BASE}/sessions/${body.code}`).set('Authorization', host).send({ status: 'ACTIVE' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('QUESTIONS_INCOMPLETE');
  });

  test('another host cannot start it (403) and nobody can ask for FINISHED (400)', async () => {
    const { body } = await createGame();
    expect((await request(app).patch(`${BASE}/sessions/${body.code}`).set('Authorization', otherHost).send({ status: 'ACTIVE' })).status).toBe(403);
    expect((await request(app).patch(`${BASE}/sessions/${body.code}`).set('Authorization', host).send({ status: 'FINISHED' })).status).toBe(400);
  });

  test('a ready game starts, gets a timer, and then refuses new players', async () => {
    const { body } = await createGame({ duration_seconds: 60 });
    await request(app).post(`${BASE}/sessions/${body.code}/questions/bulk`).set('Authorization', host).send({ questions: seventeenQuestions() });
    await join(body.code, await newPlayer('2091'), 'Player One');
    await join(body.code, await newPlayer('2091'), 'Player Two');

    const started = await request(app).patch(`${BASE}/sessions/${body.code}`).set('Authorization', host).send({ status: 'ACTIVE' });
    expect(started.status).toBe(200);
    expect(started.body.status).toBe('ACTIVE');
    expect(new Date(started.body.ends_at) - new Date(started.body.started_at)).toBe(60 * 1000);

    const late = await join(body.code, await newPlayer('2091'), 'Latecomer');
    expect(late.status).toBe(409);
    expect(late.body.error.code).toBe('SESSION_NOT_JOINABLE');
  });
});
