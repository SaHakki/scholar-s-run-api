// Empties the database completely: every table, and the two lists that
// remember which migrations and seeders have run.

const { sequelize } = require('../src/models');
const env = require('../src/config/env');

async function main() {
  if (env.nodeEnv === 'production') {
    throw new Error('db:reset is for development only.');
  }

  // Never allow the test setup to wipe a non-test database.
  if (env.nodeEnv === 'test' && !env.db.name.endsWith('_test')) {
    throw new Error(
      'Refusing to wipe database: test database name must end with "_test".'
    );
  }

  await sequelize.query('DROP SCHEMA public CASCADE');
  await sequelize.query('CREATE SCHEMA public');

  console.log(`Database ${env.db.name} is empty.`);
  await sequelize.close();
}

main().catch(async (error) => {
  console.error('DB WIPE FAILED:', error.message);

  await sequelize.close().catch(() => {});
  process.exit(1);
});
