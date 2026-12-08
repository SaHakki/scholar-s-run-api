// Small helpers shared by the HTTP tests.
const request = require('supertest');
const app = require('../../src/app');

// The demo password your own seeder (demo-passwords) gives the seeded accounts.
const DEMO_PASSWORD = 'Scholar-Demo-2026';

// Logs in a seeded account and returns its "Authorization" header value.
async function bearer(schoolId) {
  const res = await request(app).post('/api/v1/auth/login').send({ school_id: schoolId, password: DEMO_PASSWORD });
  if (res.status !== 200) throw new Error(`login of ${schoolId} answered ${res.status}`);
  return `Bearer ${res.body.token}`;
}

// A brand-new PLAYER, registered and logged in. Games lock their players, so tests
// that play a game use new accounts instead of the seeded ones.
// Every test file passes its own prefix, so two files never pick the same school ID.
let counter = 0;
async function newPlayer(prefix) {
  counter += 1;
  const start = Math.floor(Math.random() * 9000);
  const schoolId = `${prefix}-${String(1000 + ((start + counter) % 9000))}`;
  const password = 'TestPass123';
  const reg = await request(app).post('/api/v1/auth/register').send({
    school_id: schoolId, full_name: `Test ${schoolId}`, email: `${schoolId}@example.test`, password,
  });
  if (reg.status !== 201) throw new Error(`register of ${schoolId} answered ${reg.status}`);
  const login = await request(app).post('/api/v1/auth/login').send({ school_id: schoolId, password });
  return { schoolId, userId: reg.body.user.user_id, auth: `Bearer ${login.body.token}` };
}

// 7 locations with 1 question each and the Social Hall (location 5) with 10.
// Locations are numbered in the order of the locations seeder: 1 Admin, 2 Manggahan,
// 3 Clinic, 4 Library, 5 Social Hall, 6 ICT, 7 BME, 8 CICT. The right choice is always B.
function seventeenQuestions() {
  const q = (locationId, n) => ({
    location_id: locationId,
    question_text: `Demo question ${n} for location ${locationId}`,
    choice_a: 'Wrong A', choice_b: 'Right answer', choice_c: 'Wrong C', choice_d: 'Wrong D',
    correct_choice: 'B',
  });
  const questions = [1, 2, 3, 4, 6, 7, 8].map((loc) => q(loc, 1));
  for (let n = 1; n <= 10; n += 1) questions.push(q(5, n));
  return questions;
}

module.exports = { app, request, bearer, newPlayer, seventeenQuestions, DEMO_PASSWORD };
