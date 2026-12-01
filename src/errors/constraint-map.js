// A database rule was broken -> what the client should hear.
// The key is the constraint name from YOUR migration. PostgreSQL names a
// foreign key "<table>_<column>_fkey" when the migration does not name it.
// Write one entry for each constraint a client can hit.
module.exports = {
  uq_seats_session_nickname: {
    status: 409,
    code: 'NICKNAME_TAKEN',
    message: 'That nickname is already used in this game.',
  },

  uq_attempts_visit_question: {
    status: 409,
    code: 'ALREADY_ANSWERED',
    message: 'You already answered this question during this visit.',
  },

  users_school_id_key: {
    status: 409,
    code: 'SCHOOL_ID_TAKEN',
    message: 'An account with that school ID already exists.',
  },

  users_email_key: {
    status: 409,
    code: 'EMAIL_TAKEN',
    message: 'An account with that email already exists.',
  },
};

// A constraint that is not listed here still answers 409, with the code CONFLICT.
