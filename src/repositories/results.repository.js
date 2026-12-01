const { QueryTypes } = require('sequelize');
const { sequelize } = require('../models');

// The Library Game Hub reads this through GET /api/v1/results.
// One row per player who had a seat in a FINISHED game, with exactly these column names:
// session_code, started_at, ended_at, school_id, nickname, score, completed.
//
// "completed" in Scholar's Run: the player STARTED A RUN in a tournament that reached
// FINISHED, whether they survived or were eliminated. A player who joined but never
// started a run is not completed. (Write this rule in the README.)
async function findFinishedGamePlayers(since) {
  const sql = `
    SELECT g.join_code AS session_code,
           g.started_at,
           g.ends_at AS ended_at,
           u.school_id,
           s.nickname,
           CAST(ROUND(COALESCE(r.final_score, 0)) AS INTEGER) AS score,
           (r.run_id IS NOT NULL) AS completed
      FROM game_sessions g
      JOIN seats s ON s.session_id = g.session_id
      JOIN users u ON u.user_id = s.user_id
      LEFT JOIN runs r ON r.seat_id = s.seat_id
     WHERE g.status = 'FINISHED'
       AND (CAST(:since AS timestamptz) IS NULL OR g.ends_at > CAST(:since AS timestamptz))
     ORDER BY g.ends_at, score DESC`;
  return sequelize.query(sql, {
    type: QueryTypes.SELECT,
    replacements: { since: since ? since.toISOString() : null },
  });
}

module.exports = { findFinishedGamePlayers };
