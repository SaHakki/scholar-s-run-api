// UNIT tests of the account rules. The repository and the security helpers are replaced
// with jest.mock, so only the rules inside auth.service run.
jest.mock('../../src/repositories/user.repository', () => ({ findForLogin: jest.fn(), create: jest.fn() }));
jest.mock('../../src/security/password', () => ({ hash: jest.fn(), matches: jest.fn() }));
jest.mock('../../src/security/token', () => ({ issue: jest.fn() }));

const jwt = require('jsonwebtoken');
const userRepository = require('../../src/repositories/user.repository');
const password = require('../../src/security/password');
const token = require('../../src/security/token');
const authService = require('../../src/services/auth.service');

beforeEach(() => jest.resetAllMocks());

async function errorOf(promise) {
  try { await promise; } catch (error) { return error; }
  throw new Error('expected the call to fail');
}

describe('register', () => {
  test('an account is always a PLAYER, even when the body asks for ADMIN', async () => {
    password.hash.mockResolvedValue('HASHED');
    userRepository.create.mockResolvedValue({ user_id: 1 });

    await authService.register({ school_id: '2099-1234', full_name: 'Ana', email: 'ana@example.test', password: 'Plain123', role: 'ADMIN' });

    const saved = userRepository.create.mock.calls[0][0];
    expect(saved.role).toBe('PLAYER');
  });

  test('only the hash is stored, never the password itself', async () => {
    password.hash.mockResolvedValue('HASHED');
    userRepository.create.mockResolvedValue({ user_id: 1 });

    await authService.register({ school_id: '2099-1234', full_name: 'Ana', email: 'ana@example.test', password: 'Plain123' });

    const saved = userRepository.create.mock.calls[0][0];
    expect(saved.password_hash).toBe('HASHED');
    expect(saved).not.toHaveProperty('password');
  });
});

describe('login', () => {
  test('an unknown school ID and a wrong password fail with the SAME error', async () => {
    userRepository.findForLogin.mockResolvedValue(null);
    password.matches.mockResolvedValue(false);
    const unknown = await errorOf(authService.login('2099-9999', 'Whatever123'));

    userRepository.findForLogin.mockResolvedValue({ user_id: 1, password_hash: 'HASH' });
    password.matches.mockResolvedValue(false);
    const wrong = await errorOf(authService.login('2099-1001', 'Wrong12345'));

    expect(unknown.status).toBe(401);
    expect(unknown.code).toBe('INVALID_CREDENTIALS');
    expect([wrong.status, wrong.code, wrong.message]).toEqual([unknown.status, unknown.code, unknown.message]);
  });

  test('a password is compared even when there is no account, so both failures take the same time', async () => {
    userRepository.findForLogin.mockResolvedValue(null);
    password.matches.mockResolvedValue(false);

    await errorOf(authService.login('2099-9999', 'Whatever123'));

    expect(password.matches).toHaveBeenCalledWith('Whatever123', null);
  });

  test('a correct password returns a token and how long it lasts', async () => {
    userRepository.findForLogin.mockResolvedValue({ user_id: 1, password_hash: 'HASH' });
    password.matches.mockResolvedValue(true);
    token.issue.mockReturnValue(jwt.sign({ sub: 1 }, 'test-secret', { expiresIn: '1h' }));

    const result = await authService.login('2099-1001', 'Right12345');

    expect(result.expiresIn).toBe(3600);
    expect(typeof result.token).toBe('string');
  });
});
