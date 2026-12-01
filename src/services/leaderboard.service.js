const sessionService = require('./session.service');
const leaderboardRepository = require('../repositories/leaderboard.repository');
const scoring = require('./scoring');
const { conflict } = require('../errors/app-error');

// Everyone who started a run is ranked, including eliminated players.
// Order: score, accuracy, then total correct answers.
async function ranking(sessionId) {
  const rows = await leaderboardRepository.playersWithRuns(sessionId);

  const players = rows.map((row) => ({
    nickname: row.nickname,
    status: row.run_status,
    energy: Number(row.energy),
    points: Number(row.accumulated_points),
    score: Number(Number(row.score).toFixed(2)),
    correct: Number(row.correct_answers),
    total: Number(row.total_answers),
  }));

  return scoring.rankPlayers(players);
}

function shape(player) {
  return {
    rank: player.rank,
    nickname: player.nickname,
    status: player.status,
    score: player.score,
    accumulated_points: player.points,
    energy: player.energy,
    correct_answers: player.correct,
    total_answers: player.total,
    accuracy:
      player.total === 0
        ? 0
        : Number((player.correct / player.total).toFixed(4)),
  };
}

// Current standings while the game runs, final standings once it has ended.
async function leaderboard(code, limit = 10) {
  const session = await sessionService.findFresh(code);
  const ranked = await ranking(session.session_id);

  return {
    code: session.join_code,
    status: session.status,
    players: ranked.slice(0, limit).map(shape),
  };
}

// Final results: only after the tournament has finished.
async function results(code) {
  const session = await sessionService.findFresh(code);

  if (session.status !== 'FINISHED') {
    throw conflict(
      'RESULTS_NOT_READY',
      'The tournament has not finished yet.'
    );
  }

  const ranked = await ranking(session.session_id);

  return {
    code: session.join_code,
    status: session.status,
    started_at: session.started_at,
    ended_at: session.ends_at,
    winners: ranked.filter((player) => player.rank === 1).map(shape),
    players: ranked.map(shape),
  };
}

module.exports = { leaderboard, results };

