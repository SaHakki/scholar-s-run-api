'use strict';

const bcrypt = require('bcryptjs');

const DEMO_PASSWORD = 'Scholar-Demo-2026';
const ADMIN_SCHOOL_ID = '2099-1000';

const DEMO_SCHOOL_IDS = [
  '2099-1000',
  '2099-1001',
  '2099-1002',
  '2099-1003',
  '2099-1004',
  '2099-1005',
  '2099-1006',
];

module.exports = {
  async up(queryInterface) {
    const db = queryInterface.sequelize;

    const [admin] = await db.query(
      'SELECT user_id FROM users WHERE school_id = :schoolId',
      { replacements: { schoolId: ADMIN_SCHOOL_ID } }
    );

    if (admin.length === 0) {
      await queryInterface.bulkInsert('users', [{
        school_id: ADMIN_SCHOOL_ID,
        full_name: 'Sam Villanueva',
        email: 'sam.villanueva@example.test',
        role: 'ADMIN',
      }]);
    }

    const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

    await queryInterface.bulkUpdate(
      'users',
      { password_hash: hash },
      {
        password_hash: null,
        school_id: DEMO_SCHOOL_IDS,
      }
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkUpdate(
      'users',
      { password_hash: null },
      { school_id: DEMO_SCHOOL_IDS }
    );

    await queryInterface.bulkDelete(
      'users',
      { school_id: ADMIN_SCHOOL_ID },
      {}
    );
  },
};


