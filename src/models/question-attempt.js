module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'QuestionAttempt',
    {
      question_attempt_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      location_visit_id: { type: DataTypes.INTEGER, allowNull: false },
      question_id: { type: DataTypes.INTEGER, allowNull: false },
      selected_choice: { type: DataTypes.CHAR(1), allowNull: false },
      is_correct: { type: DataTypes.BOOLEAN, allowNull: false },
      points_awarded: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      energy_delta: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      answered_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    },
    { tableName: 'question_attempts', timestamps: false }
  );
