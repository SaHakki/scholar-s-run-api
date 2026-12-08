// ONE Sequelize instance (one connection pool) for the whole API.
// Every other file imports it from here - nobody opens a second one.
const { Sequelize, DataTypes } = require('sequelize');
const env = require('../config/env');
const dbConfig = require('../config/database')[env.nodeEnv];

const sequelizeOptions = { ...dbConfig };
delete sequelizeOptions.use_env_variable;

const sequelize = env.db.url
  ? new Sequelize(env.db.url, sequelizeOptions)
  : new Sequelize(
      dbConfig.database,
      dbConfig.username,
      dbConfig.password,
      sequelizeOptions
    );

const User = require('./user')(sequelize, DataTypes);
const Location = require('./location')(sequelize, DataTypes);
const GameSession = require('./game-session')(sequelize, DataTypes);
const Seat = require('./seat')(sequelize, DataTypes);
const Question = require('./question')(sequelize, DataTypes);
const Run = require('./run')(sequelize, DataTypes);
const LocationVisit = require('./location-visit')(sequelize, DataTypes);
const QuestionAttempt = require('./question-attempt')(sequelize, DataTypes);
const RewardClaim = require('./reward-claim')(sequelize, DataTypes);
const LocationRoute = require('./location-route')(sequelize, DataTypes);

// Associations = the relationship lines of the ERD, read in both directions.
User.hasMany(GameSession, { foreignKey: 'host_id' });
GameSession.belongsTo(User, { foreignKey: 'host_id', as: 'host' });

GameSession.hasMany(Seat, { foreignKey: 'session_id' });
Seat.belongsTo(GameSession, { foreignKey: 'session_id' });

User.hasMany(Seat, { foreignKey: 'user_id' });
Seat.belongsTo(User, { foreignKey: 'user_id' });

GameSession.hasMany(Question, { foreignKey: 'session_id' });
Question.belongsTo(GameSession, { foreignKey: 'session_id' });

Location.hasMany(Question, { foreignKey: 'location_id' });
Question.belongsTo(Location, { foreignKey: 'location_id' });

Seat.hasOne(Run, { foreignKey: 'seat_id' });
Run.belongsTo(Seat, { foreignKey: 'seat_id' });

Run.hasMany(LocationVisit, { foreignKey: 'run_id' });
LocationVisit.belongsTo(Run, { foreignKey: 'run_id' });

Location.hasMany(LocationVisit, { foreignKey: 'location_id' });
LocationVisit.belongsTo(Location, { foreignKey: 'location_id' });

LocationVisit.hasMany(QuestionAttempt, { foreignKey: 'location_visit_id' });
QuestionAttempt.belongsTo(LocationVisit, { foreignKey: 'location_visit_id' });

Question.hasMany(QuestionAttempt, { foreignKey: 'question_id' });
QuestionAttempt.belongsTo(Question, { foreignKey: 'question_id' });

Run.hasMany(RewardClaim, { foreignKey: 'run_id' });
RewardClaim.belongsTo(Run, { foreignKey: 'run_id' });

module.exports = {
  sequelize,
  Sequelize,
  DataTypes,
  User,
  Location,
  GameSession,
  Seat,
  Question,
  Run,
  LocationVisit,
  QuestionAttempt,
  RewardClaim,
  LocationRoute,
};
