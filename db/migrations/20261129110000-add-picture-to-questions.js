'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    // The picture is optional, so the column is nullable. It stores the URL path
    // the server chose, such as /uploads/pictures/question-5-<random>.png.
    await queryInterface.addColumn('questions', 'picture', {
      type: Sequelize.STRING(255),
      allowNull: true,
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('questions', 'picture');
  },
};
