const { body, param, query } = require('express-validator');
const { codeParam } = require('./session.validator');

const runRules = [codeParam];

const moveRules = [
  codeParam,
  body('location_id')
    .exists().withMessage('location_id is required')
    .bail()
    .isInt({ min: 1 }).withMessage('location_id must be a positive whole number')
    .toInt(),
];

const locationQuestionRules = [
  codeParam,
  param('locationId')
    .isInt({ min: 1 }).withMessage('locationId must be a positive whole number')
    .toInt(),
];

// The client sends ONLY which question and which choice. Never time, points or Energy.
const answerRules = [
  codeParam,
  body('question_id')
    .exists().withMessage('question_id is required')
    .bail()
    .isInt({ min: 1 }).withMessage('question_id must be a positive whole number')
    .toInt(),
  body('choice_index')
    .exists().withMessage('choice_index is required')
    .bail()
    .isInt({ min: 0, max: 3 }).withMessage('choice_index must be 0, 1, 2 or 3')
    .toInt(),
];

const leaderboardRules = [
  codeParam,
  query('limit').optional()
    .isInt({ min: 1, max: 12 }).withMessage('limit must be 1 to 12')   // a game has at most 12 players
    .toInt(),
];

const resultsRules = [codeParam];

module.exports = {
  runRules, moveRules, locationQuestionRules, answerRules, leaderboardRules, resultsRules,
};
