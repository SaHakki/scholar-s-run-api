'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      'ALTER TABLE users DROP CONSTRAINT IF EXISTS ck_users_role'
    );

    await queryInterface.addConstraint('users', {
      fields: ['role'],
      type: 'check',
      name: 'ck_users_role',
      where: Sequelize.literal("role IN ('PLAYER', 'HOST', 'ADMIN')"),
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      'ALTER TABLE users DROP CONSTRAINT IF EXISTS ck_users_role'
    );

    await queryInterface.addConstraint('users', {
      fields: ['role'],
      type: 'check',
      name: 'ck_users_role',
      where: Sequelize.literal("role IN ('HOST', 'PLAYER')"),
    });
  },
};

