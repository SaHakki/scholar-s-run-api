const { matchedData } = require('express-validator');
const leaderboardService = require('../services/leaderboard.service');

async function leaderboard(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { limit } = matchedData(req, { locations: ['query'] });
  res.status(200).json(await leaderboardService.leaderboard(code, limit));
}

async function results(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  res.status(200).json(await leaderboardService.results(code));
}

module.exports = { leaderboard, results };
