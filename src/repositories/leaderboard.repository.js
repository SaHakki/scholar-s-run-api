const { QueryTypes } = require('sequelize');
const { sequelize } = require('../models');

// One row per player who started a run in this game, with the numbers needed to rank them.
// "score" is the stored final score when the game is over; while it is running, it is
// what the player would score if the tournament ended now.
// Ranking itself (ties, accuracy) happens in scoring.rankPlayers, not here.
function playersWithRuns(sessionId) {
  return sequelize.query(
    `SELECT s.nickname,
            r.status AS run_status,
            r.energy,
            r.accumulated_points,
            COALESCE(r.final_score,
                     CASE WHEN r.status = 'ELIMINATED' THEN r.accumulated_points
                          ELSE r.accumulated_points * (1 + r.energy / 10.0) END) AS score,
            COALESCE(a.correct, 0) AS correct_answers,
            COALESCE(a.total, 0)   AS total_answers
       FROM runs r
       JOIN seats s ON s.seat_id = r.seat_id
       LEFT JOIN (
              SELECT v.run_id,
                     COUNT(*) AS total,
                     COUNT(*) FILTER (WHERE qa.is_correct) AS correct
                FROM question_attempts qa
                JOIN location_visits v ON v.location_visit_id = qa.location_visit_id
               GROUP BY v.run_id
            ) a ON a.run_id = r.run_id
      WHERE s.session_id = :sessionId`,
    { type: QueryTypes.SELECT, replacements: { sessionId } }
  );
}

module.exports = { playersWithRuns };
