const { body, param } = require('express-validator');

const schoolId = body('school_id')
  .exists().withMessage('school_id is required')
  .bail()
  .isString().withMessage('school_id must be text')
  .bail()
  .trim()
  .matches(/^\d{4}-\d{4}$/).withMessage('school_id looks like 2099-1234');   // column: VARCHAR(20)

// There is NO rule for "role": matchedData drops it, so a client can never choose it.
const registerRules = [
  schoolId,
  body('full_name')
    .exists().withMessage('full_name is required')
    .bail()
    .isString().withMessage('full_name must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('full_name must be 2 to 100 characters long'),
  body('email')
    .exists().withMessage('email is required')
    .bail()
    .isString().withMessage('email must be text')
    .bail()
    .trim()
    .isLength({ max: 255 }).withMessage('email must be at most 255 characters long')
    .bail()
    .isEmail().withMessage('email must be a valid address'),
  body('password')
    .exists().withMessage('password is required')
    .bail()
    .isString().withMessage('password must be text')
    .bail()
    .isLength({ min: 8 }).withMessage('password must be at least 8 characters long')
    .bail()
    // bcrypt reads only the first 72 BYTES, so longer passwords are refused, not cut.
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72).withMessage('password must be at most 72 bytes long')
    .bail()
    .matches(/[A-Za-z]/).withMessage('password needs at least one letter')
    .matches(/\d/).withMessage('password needs at least one number'),
];

// Login only checks that the fields are there. A pattern here would tell a stranger which IDs are possible.
const loginRules = [
  body('school_id')
    .exists().withMessage('school_id is required').bail()
    .isString().withMessage('school_id must be text'),
  body('password')
    .exists().withMessage('password is required').bail()
    .isString().withMessage('password must be text'),
];

const roleRules = [
  param('id').isInt({ min: 1 }).withMessage('id must be a positive whole number').toInt(),
  body('role')
    .exists().withMessage('role is required')
    .bail()
    .isString().withMessage('role must be text')
    .bail()
    .trim()
    .toUpperCase()
    .isIn(['PLAYER', 'HOST', 'ADMIN']).withMessage('role must be PLAYER, HOST or ADMIN'),
];

module.exports = { registerRules, loginRules, roleRules };
