module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'LocationRoute',
    {
      location_route_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      from_location_id: { type: DataTypes.INTEGER, allowNull: false },
      to_location_id: { type: DataTypes.INTEGER, allowNull: false },
    },
    { tableName: 'location_routes', timestamps: false }
  );
