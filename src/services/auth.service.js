const jwt = require('jsonwebtoken');
const userRepository = require('../repositories/user.repository');
const password = require('../security/password');
const token = require('../security/token');
const { unauthorized } = require('../errors/app-error');

async function register(data) {
  const passwordHash = await password.hash(data.password);

  return userRepository.create({
    school_id: data.school_id,
    full_name: data.full_name,
    email: data.email,
    role: 'PLAYER',
    password_hash: passwordHash,
  });
}

async function login(schoolId, plainPassword) {
  const user = await userRepository.findForLogin(schoolId);

  const ok = await password.matches(
    plainPassword,
    user ? user.password_hash : null
  );

  if (!user || !ok) {
    throw unauthorized(
      'The school ID or the password is wrong.',
      'INVALID_CREDENTIALS'
    );
  }

  const signed = token.issue(user);
  const { iat, exp } = jwt.decode(signed);

  return {
    token: signed,
    expiresIn: exp - iat,
    user,
  };
}

module.exports = { register, login };
