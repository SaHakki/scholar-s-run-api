const { body, param, query } = require('express-validator');
const {
  MIN_DURATION_SECONDS, MAX_DURATION_SECONDS,
} = require('../config/game-rules');

// Hub Contract rule 5: a join code is six digits and does not start with 0.
const codeParam = param('code')
  .matches(/^[1-9][0-9]{5}$/).withMessage('the join code must be six digits');

// POST /sessions. The body is optional: without it the game lasts 12 minutes (720 s).
// A shorter game exists so a test can play a whole tournament in seconds.
const createRules = [
  body('duration_seconds')
    .optional()
    .isInt({ min: MIN_DURATION_SECONDS, max: MAX_DURATION_SECONDS })
    .withMessage(`duration_seconds must be a whole number from ${MIN_DURATION_SECONDS} to ${MAX_DURATION_SECONDS}`)
    .toInt(),
];

// Reading one game, optionally with its questions: GET /sessions/123456?include=questions
const getRules = [
  codeParam,
  query('include').optional().isIn(['questions']).withMessage('include must be: questions'),
];

// Only the host may start a game. The server alone moves a game to FINISHED, when the timer runs out.
const statusRules = [
  codeParam,
  body('status')
    .exists().withMessage('status is required')
    .bail()
    .isString().withMessage('status must be text')
    .bail()
    .trim()
    .toUpperCase()
    .isIn(['ACTIVE']).withMessage('status must be ACTIVE'),
];

const joinRules = [                      // nickname VARCHAR(50) NOT NULL
  codeParam,
  body('nickname')
    .exists().withMessage('nickname is required')
    .bail()
    .isString().withMessage('nickname must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage('nickname must be 2 to 50 characters long'),
];

module.exports = { codeParam, createRules, getRules, statusRules, joinRules };
