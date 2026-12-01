const { matchedData } = require('express-validator');
const runService = require('../services/run.service');

function runJson(run) {
  return {
    status: run.status,
    energy: run.energy,
    accumulated_points: run.accumulated_points,
    final_score: run.final_score === null ? null : Number(run.final_score),
    started_at: run.started_at,
    ended_at: run.ended_at,
  };
}

// 201 for a new run, 200 when the player already had one.
async function start(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { run, created } = await runService.start(code, req.user);
  res.status(created ? 201 : 200).json({ run: runJson(run) });
}

async function mine(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { run, visit } = await runService.mine(code, req.user);
  res.status(200).json({ run: runJson(run), visit });
}

module.exports = { start, mine, runJson };
