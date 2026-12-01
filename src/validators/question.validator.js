const { body, param, query } = require('express-validator');
const { MAX_BULK_QUESTIONS } = require('../config/game-rules');
const { pageRules, sortRules } = require('./list.validator');

// Values in the URL. A join code is six digits and does not start with 0.
const codeParam = param('code')
  .matches(/^[1-9][0-9]{5}$/)
  .withMessage('the join code must be six digits')
  .bail();

const questionIdParam = param('questionId')
  .isInt({ min: 1 }).withMessage('questionId must be a positive whole number')
  .toInt();

// Fields of ONE question. "prefix" lets the bulk endpoint reuse them for every
// element of its array ("questions.*.").
function text(path, min, max) {
  return body(path)
    .exists().withMessage(`${path} is required`)
    .bail()
    .isString().withMessage(`${path} must be text`)
    .bail()
    .trim()
    .isLength({ min, max }).withMessage(`${path} must be ${min} to ${max} characters long`);
}

function fieldRules(prefix = '') {
  return [
    body(`${prefix}location_id`)
      .exists().withMessage(`${prefix}location_id is required`)
      .bail()
      .isInt({ min: 1 }).withMessage(`${prefix}location_id must be a positive whole number`)
      .toInt(),
    text(`${prefix}question_text`, 5, 500),
    text(`${prefix}choice_a`, 1, 200),
    text(`${prefix}choice_b`, 1, 200),
    text(`${prefix}choice_c`, 1, 200),
    text(`${prefix}choice_d`, 1, 200),
    body(`${prefix}correct_choice`)          // CHECK IN ('A','B','C','D')
      .exists().withMessage(`${prefix}correct_choice is required`)
      .bail()
      .isString().withMessage(`${prefix}correct_choice must be text`)
      .bail()
      .trim()
      .toUpperCase()
      .isIn(['A', 'B', 'C', 'D']).withMessage(`${prefix}correct_choice must be A, B, C or D`),
  ];
}

// The list: paging, an allow-listed sort, a search word and a location filter.
const listRules = [
  codeParam,
  ...pageRules,
  ...sortRules(['question_id', 'location_id', 'question_text']),
  query('q').optional().isString().trim().isLength({ max: 100 })
    .withMessage('q must be at most 100 characters long'),
  query('location_id').optional().isInt({ min: 1 })
    .withMessage('location_id must be a positive whole number').toInt(),
];

const getRules = [codeParam, questionIdParam];
const createRules = [codeParam, ...fieldRules()];
// PUT replaces the whole question, so every field is required again.
const updateRules = [codeParam, questionIdParam, ...fieldRules()];
const deleteRules = getRules;
const pictureRules = [codeParam, questionIdParam];

const bulkRules = [
  codeParam,
  body('questions')
    .isArray({ min: 1, max: MAX_BULK_QUESTIONS })
    .withMessage(`questions must be a list of 1 to ${MAX_BULK_QUESTIONS} questions`),
  body('questions.*')
    .isObject({ strict: true })
    .withMessage('each question must be an object'),
  ...fieldRules('questions.*.'),
];


module.exports = {
  listRules, getRules, createRules, updateRules, deleteRules, pictureRules, bulkRules,
};
