// HTTP tests of the question bank: paging, search, bulk create, the Social Hall limit,
// owner rules, and the picture upload.
const fs = require('fs');
const path = require('path');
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

// A new waiting game that already has the 17 questions.
async function gameWithQuestions() {
  const { body } = await request(app).post(`${BASE}/sessions`).set('Authorization', host).send({ duration_seconds: 60 });
  const bulk = await request(app).post(`${BASE}/sessions/${body.code}/questions/bulk`).set('Authorization', host).send({ questions: seventeenQuestions() });
  return { code: body.code, questions: bulk.body.data };
}

describe('bulk create', () => {
  test('17 questions are created together, with ids', async () => {
    const { questions } = await gameWithQuestions();
    expect(questions).toHaveLength(17);
    expect(questions[0].id).toEqual(expect.any(Number));
  });

  test('one invalid question refuses the whole request and saves nothing', async () => {
    const { body } = await request(app).post(`${BASE}/sessions`).set('Authorization', host).send();
    const bad = [...seventeenQuestions().slice(0, 3), { ...seventeenQuestions()[0], correct_choice: 'Z' }];
    const res = await request(app).post(`${BASE}/sessions/${body.code}/questions/bulk`).set('Authorization', host).send({ questions: bad });
    expect(res.status).toBe(400);

    const list = await request(app).get(`${BASE}/sessions/${body.code}/questions`).set('Authorization', host);
    expect(list.body.meta.total).toBe(0);
  });

  test('the Social Hall cannot get an 11th question: 409', async () => {
    const { code } = await gameWithQuestions();
    const res = await request(app).post(`${BASE}/sessions/${code}/questions`).set('Authorization', host)
      .send({ ...seventeenQuestions()[8], question_text: 'An eleventh question for the hall' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SOCIAL_HALL_FULL');
  });
});

describe('the list', () => {
  test('is paged in a { data, meta } envelope', async () => {
    const { code } = await gameWithQuestions();
    const res = await request(app).get(`${BASE}/sessions/${code}/questions?page=2&limit=5`).set('Authorization', host);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(5);
    expect(res.body.meta).toMatchObject({ page: 2, limit: 5, total: 17, pages: 4 });
  });

  test('can be searched and filtered, and an empty result is still 200', async () => {
    const { code } = await gameWithQuestions();
    const search = await request(app).get(`${BASE}/sessions/${code}/questions?q=location 5`).set('Authorization', host);
    expect(search.body.meta.total).toBe(10);
    const filter = await request(app).get(`${BASE}/sessions/${code}/questions?location_id=5`).set('Authorization', host);
    expect(filter.body.meta.total).toBe(10);
    const none = await request(app).get(`${BASE}/sessions/${code}/questions?q=zzznomatch`).set('Authorization', host);
    expect(none.status).toBe(200);
    expect(none.body.data).toEqual([]);
  });

  test('a sort column that is not on the allow-list answers 400', async () => {
    const { code } = await gameWithQuestions();
    const res = await request(app).get(`${BASE}/sessions/${code}/questions?sort=password`).set('Authorization', host);
    expect(res.status).toBe(400);
  });
});

describe('who may touch the questions', () => {
  test('another host and a player get 403, no token gets 401, an unknown game 404', async () => {
    const { code } = await gameWithQuestions();
    const player = await newPlayer('2090');
    expect((await request(app).get(`${BASE}/sessions/${code}/questions`).set('Authorization', otherHost)).status).toBe(403);
    expect((await request(app).get(`${BASE}/sessions/${code}/questions`).set('Authorization', player.auth)).status).toBe(403);
    expect((await request(app).get(`${BASE}/sessions/${code}/questions`)).status).toBe(401);
    expect((await request(app).get(`${BASE}/sessions/999999/questions`).set('Authorization', host)).status).toBe(404);
  });

  test('?include=questions on the game is for its owner only', async () => {
    const { code } = await gameWithQuestions();
    const mine = await request(app).get(`${BASE}/sessions/${code}?include=questions`).set('Authorization', host);
    expect(mine.status).toBe(200);
    expect(mine.body.questions).toHaveLength(17);
    const theirs = await request(app).get(`${BASE}/sessions/${code}?include=questions`).set('Authorization', otherHost);
    expect(theirs.status).toBe(403);
  });
});

describe('one question', () => {
  test('can be read, replaced, and deleted', async () => {
    const { code, questions } = await gameWithQuestions();
    const id = questions[0].id;
    const url = `${BASE}/sessions/${code}/questions/${id}`;

    expect((await request(app).get(url).set('Authorization', host)).body.id).toBe(id);

    const put = await request(app).put(url).set('Authorization', host).send({ ...seventeenQuestions()[0], question_text: 'A question with new wording' });
    expect(put.status).toBe(200);
    expect(put.body.question_text).toBe('A question with new wording');

    expect((await request(app).delete(url).set('Authorization', host)).status).toBe(204);
    const gone = await request(app).get(url).set('Authorization', host);
    expect(gone.status).toBe(404);
    expect(gone.body.error.code).toBe('QUESTION_NOT_FOUND');
  });

  test('cannot be changed once the game has started: 409', async () => {
    const { code, questions } = await gameWithQuestions();
    await request(app).post(`${BASE}/sessions/${code}/players`).set('Authorization', (await newPlayer('2090')).auth).send({ nickname: 'Player One' });
    await request(app).post(`${BASE}/sessions/${code}/players`).set('Authorization', (await newPlayer('2090')).auth).send({ nickname: 'Player Two' });
    const started = await request(app).patch(`${BASE}/sessions/${code}`).set('Authorization', host).send({ status: 'ACTIVE' });
    expect(started.status).toBe(200);

    const res = await request(app).put(`${BASE}/sessions/${code}/questions/${questions[0].id}`).set('Authorization', host).send(seventeenQuestions()[0]);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SESSION_NOT_EDITABLE');
  });
});

describe('the picture upload', () => {
  const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

  test('a PNG is stored under a name the server chose', async () => {
    const { code, questions } = await gameWithQuestions();
    const res = await request(app).put(`${BASE}/sessions/${code}/questions/${questions[0].id}/cover`)
      .set('Authorization', host).attach('cover', PNG, 'my holiday photo.png');
    expect(res.status).toBe(200);
    expect(res.body.picture).toMatch(/^\/uploads\/pictures\/question-\d+-[0-9a-f-]+\.png$/);
    expect(res.body.picture).not.toMatch(/holiday/);
    fs.unlinkSync(path.join(__dirname, '..', '..', res.body.picture));      // leave no test file behind
  });

  test('a file that is not a PNG or JPEG answers 400', async () => {
    const { code, questions } = await gameWithQuestions();
    const res = await request(app).put(`${BASE}/sessions/${code}/questions/${questions[0].id}/cover`)
      .set('Authorization', host).attach('cover', Buffer.from('plain text'), 'notes.txt');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_FILE_TYPE');
  });

  test('a picture over 1 MB answers 413', async () => {
    const { code, questions } = await gameWithQuestions();
    const res = await request(app).put(`${BASE}/sessions/${code}/questions/${questions[0].id}/cover`)
      .set('Authorization', host).attach('cover', Buffer.alloc(1200000), 'huge.png');
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('FILE_TOO_LARGE');
  });
});
