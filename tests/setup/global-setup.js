// Runs ONCE before all tests. Jest uses the separate test database.
// Every run starts from a clean database with migrations and seed data.

const { execSync } = require('child_process');

module.exports = async () => {
  const run = (command) =>
    execSync(command, {
      stdio: 'pipe',
      env: { ...process.env, NODE_ENV: 'test' },
    });

  try {
    run('npx sequelize-cli db:create');
  } catch (error) {
    const output = [
      error.message,
      error.stderr?.toString(),
      error.stdout?.toString(),
    ].join('\n');

    if (!/already exists/i.test(output)) {
      throw error;
    }
  }

  run('node scripts/db-wipe.js');
  run('npx sequelize-cli db:migrate');
  run('npx sequelize-cli db:seed:all');
};
