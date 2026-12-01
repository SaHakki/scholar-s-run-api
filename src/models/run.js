module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'Run',
    {
      run_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      seat_id: { type: DataTypes.INTEGER, allowNull: false, unique: true },
      status: { type: DataTypes.STRING(20), allowNull: false, defaultValue: 'ACTIVE' },
      energy: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 5 },
      accumulated_points: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
      final_score: { type: DataTypes.DECIMAL(10, 2), allowNull: true },
      started_at: { type: DataTypes.DATE },
      ended_at: { type: DataTypes.DATE },
    },
    { tableName: 'runs', timestamps: false }
  );
