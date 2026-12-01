'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const sequelize = queryInterface.sequelize;

    await sequelize.transaction(async (transaction) => {
      // 1. Find duplicate answers within the same visit.
      // The first attempt keeps the original question.
      const [duplicates] = await sequelize.query(
        `
          SELECT question_attempt_id, question_id
          FROM (
            SELECT
              question_attempt_id,
              question_id,
              ROW_NUMBER() OVER (
                PARTITION BY location_visit_id, question_id
                ORDER BY question_attempt_id
              ) AS attempt_number
            FROM question_attempts
          ) ranked
          WHERE attempt_number > 1
          ORDER BY question_attempt_id
        `,
        { transaction }
      );

      // 2. Give each duplicate attempt its own copied question.
      for (const duplicate of duplicates) {
        const [newQuestions] = await sequelize.query(
          `
            INSERT INTO questions (
              session_id,
              location_id,
              question_text,
              choice_a,
              choice_b,
              choice_c,
              choice_d,
              correct_choice,
              picture
            )
            SELECT
              session_id,
              location_id,
              question_text || ' [Recovered attempt '
                || CAST(:attemptId AS TEXT) || ']',
              choice_a,
              choice_b,
              choice_c,
              choice_d,
              correct_choice,
              picture
            FROM questions
            WHERE question_id = :questionId
            RETURNING question_id
          `,
          {
            replacements: {
              attemptId: duplicate.question_attempt_id,
              questionId: duplicate.question_id,
            },
            transaction,
          }
        );

        // Stop and roll back if the original question is missing.
        if (newQuestions.length === 0) {
          throw new Error(
            `Cannot repair attempt ${duplicate.question_attempt_id}: ` +
            `question ${duplicate.question_id} does not exist.`
          );
        }

        // 3. Preserve the attempt and point it to its copied question.
        await sequelize.query(
          `
            UPDATE question_attempts
            SET question_id = :newQuestionId
            WHERE question_attempt_id = :attemptId
          `,
          {
            replacements: {
              newQuestionId: newQuestions[0].question_id,
              attemptId: duplicate.question_attempt_id,
            },
            transaction,
          }
        );
      }

      // 4. Add the constraint after all duplicates have been repaired.
      await queryInterface.addConstraint('question_attempts', {
        type: 'unique',
        name: 'uq_attempts_visit_question',
        fields: ['location_visit_id', 'question_id'],
        transaction,
      });
    });
  },

  async down(queryInterface) {
    // Keep recovered question copies because historical attempts reference them.
    await queryInterface.removeConstraint(
      'question_attempts',
      'uq_attempts_visit_question'
    );
  },
};

