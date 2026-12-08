// HTTP tests of a whole game: lobby, runs, moves, answers, the timer, and the final results.
const { app, request, bearer, newPlayer, seventeenQuestions } = require('../setup/helpers');
const { sequelize, GameSession } = require('../../src/models');

jest.setTimeout(60000);
afterAll(() => sequelize.close());

const BASE = '/api/v1';
let host;
let a;
let b;
let code;
let startedAt;
const questionAt = {};         // location id -> question id
const hall = [];               // the ten Social Hall question ids

const post = (player, url, body) => request(app).post(`${BASE}/sessions/${code}${url}`).set('Authorization', player.auth || player).send(body);
const answer = (player, questionId, choiceIndex) => post(player, '/answers', { question_id: questionId, choice_index: choiceIndex });
const move = (player, locationId) => post(player, '/locations', { location_id: locationId });

beforeAll(async () => {
  host = await bearer('2099-1001');
  a = await newPlayer('2089');
  b = await newPlayer('2089');

  code = (await request(app).post(`${BASE}/sessions`).set('Authorization', host).send({ duration_seconds: 120 })).body.code;
  const bulk = await request(app).post(`${BASE}/sessions/${code}/questions/bulk`).set('Authorization', host).send({ questions: seventeenQuestions() });
  bulk.body.data.forEach((q) => { if (q.location_id === 5) hall.push(q.id); else questionAt[q.location_id] = q.id; });

  await post(a, '/players', { nickname: 'Scholar A' });
  await post(b, '/players', { nickname: 'Scholar B' });
  const started = await request(app).patch(`${BASE}/sessions/${code}`).set('Authorization', host).send({ status: 'ACTIVE' });
  startedAt = started.body.started_at;
});

describe('before playing', () => {
  test('a run starts with 5 Energy and 0 points; starting again returns the same run', async () => {
    const first = await post(a, '/runs');
    expect(first.status).toBe(201);
    expect(first.body.run).toMatchObject({ energy: 5, accumulated_points: 0, status: 'ACTIVE' });
    expect((await post(a, '/runs')).status).toBe(200);
    expect((await post(b, '/runs')).status).toBe(201);
  });

  test('a host without a seat cannot start a run: 403', async () => {
    expect((await post(host, '/runs')).status).toBe(403);
  });

  test('nobody can answer before choosing a location', async () => {
    const res = await answer(a, questionAt[3], 1);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NOT_AT_A_LOCATION');
  });

  test('a choice_index outside 0 to 3 answers 400', async () => {
    expect((await answer(a, questionAt[3], 4)).status).toBe(400);
  });
});

describe('player A plays', () => {
  test('a perfect Clinic visit gives 20 points and +1 Energy, and the answer is never revealed', async () => {
    expect((await move(a, 3)).status).toBe(200);

    const read = await request(app).get(`${BASE}/sessions/${code}/locations/3/questions`).set('Authorization', a.auth);
    expect(read.status).toBe(200);
    expect(read.body.remaining).toBe(1);
    expect(JSON.stringify(read.body)).not.toMatch(/correct/);

    const res = await answer(a, questionAt[3], 1);
    expect(res.status).toBe(201);
    expect(res.body.correct).toBe(true);
    expect(res.body.points_awarded).toBe(20);
    expect(res.body.run.energy).toBe(6);
    expect(res.body.visit.perfect).toBe(true);
    expect(res.body.reward).toEqual({ location: 'The Clinic', energy_awarded: 1 });
  });

  test('a player can only move to a connected location', async () => {
    const res = await move(a, 7);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('NOT_CONNECTED');
  });

  test('a player cannot leave the Social Hall half way, and cannot answer a question twice', async () => {
    expect((await move(a, 5)).status).toBe(200);
    expect((await answer(a, hall[0], 1)).status).toBe(201);

    const twice = await answer(a, hall[0], 1);
    expect(twice.status).toBe(409);
    expect(twice.body.error.code).toBe('ALREADY_ANSWERED');

    const leave = await move(a, 4);
    expect(leave.status).toBe(409);
    expect(leave.body.error.code).toBe('VISIT_NOT_FINISHED');
  });

  test('a perfect Social Hall turns 200 points into 500', async () => {
    let last;
    for (let i = 1; i < 10; i += 1) last = await answer(a, hall[i], 1);
    expect(last.body.points_awarded).toBe(320);
    expect(last.body.visit.perfect).toBe(true);
    expect(last.body.run.accumulated_points).toBe(520);        // 20 at the Clinic + 500 in the hall
  });

  test('a visited location stays locked until all eight are visited', async () => {
    const res = await move(a, 3);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('LOCATION_LOCKED');
  });

  test('a wrong answer costs 1 Energy and earns no reward', async () => {
    expect((await move(a, 4)).status).toBe(200);
    const res = await answer(a, questionAt[4], 0);
    expect(res.body.correct).toBe(false);
    expect(res.body.points_awarded).toBe(0);
    expect(res.body.run.energy).toBe(5);
    expect(res.body.reward).toBeNull();
  });
});

describe('the timer ends the tournament', () => {
  beforeAll(async () => {
    // Do not wait two minutes: put the end of the game in the past.
    await GameSession.update({ ends_at: new Date(new Date(startedAt).getTime() + 1) }, { where: { join_code: code } });
  });

  test('the next request closes the game, and answering is refused', async () => {
    const res = await answer(a, questionAt[1], 1);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SESSION_ENDED');
    const game = await request(app).get(`${BASE}/sessions/${code}`).set('Authorization', host);
    expect(game.body.status).toBe('FINISHED');
  });

  test('the final leaderboard applies the Energy multiplier: 520 x 1.5 = 780', async () => {
    const res = await request(app).get(`${BASE}/sessions/${code}/leaderboard`).set('Authorization', a.auth);
    expect(res.status).toBe(200);
    const [first, second] = res.body.players;
    expect(first).toMatchObject({ nickname: 'Scholar A', rank: 1, status: 'FINISHED', score: 780 });
    expect(second).toMatchObject({ nickname: 'Scholar B', rank: 2, score: 0 });
  });

  test('the tournament results name the winner', async () => {
    const res = await request(app).get(`${BASE}/sessions/${code}/results`).set('Authorization', a.auth);
    expect(res.status).toBe(200);
    expect(res.body.winners).toHaveLength(1);
    expect(res.body.winners[0].nickname).toBe('Scholar A');
  });

  test('the Hub sees the game, with both players completed', async () => {
    const res = await request(app).get(`${BASE}/results`).set('X-Hub-Key', process.env.HUB_API_KEY);
    expect(res.status).toBe(200);
    const game = res.body.results.find((g) => g.session_code === code);
    expect(game).toBeDefined();
    expect(game.players).toHaveLength(2);
    expect(game.players.every((p) => p.completed)).toBe(true);
    expect(game.podium[0].nickname).toBe('Scholar A');
  });
});

describe('results before the end', () => {
  test('a running game has no results yet', async () => {
    const live = (await request(app).post(`${BASE}/sessions`).set('Authorization', host).send({ duration_seconds: 60 })).body.code;
    const res = await request(app).get(`${BASE}/sessions/${live}/results`).set('Authorization', host);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('RESULTS_NOT_READY');
  });
});
