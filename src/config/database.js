// Database settings for BOTH the running API and sequelize-cli.
// Supports local PostgreSQL and hosted databases through DATABASE_URL.

const env = require('./env');

const settings = {
  dialect: 'postgres',
  logging: false,

  // Track seeders so running them twice won't duplicate data.
  seederStorage: 'sequelize',

  pool: {
    max: 10,
    min: 0,
    idle: 10000,
  },
};

// Use the hosted connection string when DATABASE_URL is available.
if (env.db.url) {
  settings.use_env_variable = 'DATABASE_URL';
} else {
  settings.username = env.db.user;
  settings.password = env.db.password;
  settings.database = env.db.name;
  settings.host = env.db.host;
  settings.port = env.db.port;
}

// Enable SSL only when explicitly requested.
if (env.db.ssl) {
  settings.dialectOptions = {
    ssl: {
      require: true,
      rejectUnauthorized: false,
    },
  };
}

module.exports = {
  development: settings,
  test: settings,
  production: settings,
};
