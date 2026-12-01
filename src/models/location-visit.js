module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'LocationVisit',
    {
      location_visit_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      run_id: { type: DataTypes.INTEGER, allowNull: false },
      location_id: { type: DataTypes.INTEGER, allowNull: false },
      visit_number: { type: DataTypes.INTEGER, allowNull: false },
      is_perfect: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: false },
      entered_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
      completed_at: { type: DataTypes.DATE, allowNull: true },
    },
    { tableName: 'location_visits', timestamps: false }
  );
