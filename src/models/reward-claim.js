module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    'RewardClaim',
    {
      reward_claim_id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
      run_id: { type: DataTypes.INTEGER, allowNull: false },
      location_id: { type: DataTypes.INTEGER, allowNull: false },
      energy_awarded: { type: DataTypes.INTEGER, allowNull: false },
      claimed_at: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
    },
    { tableName: 'location_rewards_claimed', timestamps: false }
  );
