// HTTP tests of the accounts module with supertest: a real request goes through
// the route, validator, controller, service and repository to the TEST database.
const { app, request, bearer, newPlayer } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

jest.setTimeout(30000);
afterAll(() => sequelize.close());

const BASE = '/api/v1';

describe('register', () => {
  test('creates a PLAYER, even when the body asks for ADMIN, and never returns a password or hash', async () => {
    const res = await request(app).post(`${BASE}/auth/register`).send({
      school_id: '2088-1001', full_name: 'Role Test', email: 'role.test@example.test', password: 'TestPass123', role: 'ADMIN',
    });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('PLAYER');
    expect(JSON.stringify(res.body)).not.toMatch(/password|\$2[aby]\$/i);
  });

  test('a school ID that is already registered answers 409', async () => {
    const body = { school_id: '2088-1002', full_name: 'First', email: 'first.dup@example.test', password: 'TestPass123' };
    expect((await request(app).post(`${BASE}/auth/register`).send(body)).status).toBe(201);

    const res = await request(app).post(`${BASE}/auth/register`).send({ ...body, email: 'second.dup@example.test' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('SCHOOL_ID_TAKEN');
  });

  test('a weak password answers 400 with the error format', async () => {
    const res = await request(app).post(`${BASE}/auth/register`).send({
      school_id: '2088-1003', full_name: 'Weak', email: 'weak@example.test', password: 'short',
    });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_FAILED');
  });
});

describe('login', () => {
  test('a wrong password and an unknown school ID get the same 401', async () => {
    const wrong = await request(app).post(`${BASE}/auth/login`).send({ school_id: '2099-1001', password: 'WrongPass123' });
    const unknown = await request(app).post(`${BASE}/auth/login`).send({ school_id: '2099-9999', password: 'WrongPass123' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
    expect(wrong.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  test('a seeded account logs in and gets a bearer token', async () => {
    const auth = await bearer('2099-1001');
    expect(auth).toMatch(/^Bearer .+/);
  });
});

describe('who am I', () => {
  test('GET /auth/me answers with the account of the token', async () => {
    const auth = await bearer('2099-1001');
    const res = await request(app).get(`${BASE}/auth/me`).set('Authorization', auth);
    expect(res.status).toBe(200);
    expect(res.body.user.school_id).toBe('2099-1001');
    expect(res.body.user.role).toBe('HOST');
  });

  test('no token, a changed token and the old X-Demo-User header all answer 401', async () => {
    const auth = await bearer('2099-1001');
    expect((await request(app).get(`${BASE}/auth/me`)).body.error.code).toBe('AUTH_REQUIRED');
    const changed = await request(app).get(`${BASE}/auth/me`).set('Authorization', `${auth}x`);
    expect(changed.status).toBe(401);
    expect(changed.body.error.code).toBe('INVALID_TOKEN');
    const demo = await request(app).get(`${BASE}/auth/me`).set('X-Demo-User', '2099-1001');
    expect(demo.status).toBe(401);
  });
});

describe('admin routes', () => {
  test('a player cannot list the accounts: 403', async () => {
    const player = await newPlayer('2092');
    const res = await request(app).get(`${BASE}/users`).set('Authorization', player.auth);
    expect(res.status).toBe(403);
  });

  test('an admin can list the accounts, and none shows a password hash', async () => {
    const res = await request(app).get(`${BASE}/users`).set('Authorization', await bearer('2099-1000'));
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(7);
    res.body.forEach((user) => expect(user).not.toHaveProperty('password_hash'));
  });

  test('an admin can promote another account but not change their own role', async () => {
    const admin = await bearer('2099-1000');
    const player = await newPlayer('2092');
    const promoted = await request(app).patch(`${BASE}/users/${player.userId}/role`).set('Authorization', admin).send({ role: 'HOST' });
    expect(promoted.status).toBe(200);
    expect(promoted.body.user.role).toBe('HOST');

    const me = await request(app).get(`${BASE}/auth/me`).set('Authorization', admin);
    const own = await request(app).patch(`${BASE}/users/${me.body.user.user_id}/role`).set('Authorization', admin).send({ role: 'PLAYER' });
    expect(own.status).toBe(409);
    expect(own.body.error.code).toBe('CANNOT_CHANGE_OWN_ROLE');
  });
});
