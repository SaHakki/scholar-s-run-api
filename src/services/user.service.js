const userRepository = require('../repositories/user.repository');
const { notFound, conflict } = require('../errors/app-error');

function list() {
  return userRepository.findAll();
}

async function changeRole(userId, role, actor) {
  if (userId === actor.user_id) {
    throw conflict(
      'CANNOT_CHANGE_OWN_ROLE',
      'An admin cannot change their own role.'
    );
  }

  const user = await userRepository.findById(userId);

  if (!user) {
    throw notFound('USER_NOT_FOUND', `No account has the id ${userId}.`);
  }

  return userRepository.update(user, { role });
}

module.exports = { list, changeRole };
