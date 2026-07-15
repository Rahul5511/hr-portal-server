const { body } = require('express-validator');

const strongPassword = body('newPassword')
  .isString().withMessage('New password must be a string')
  .isLength({ min: 8 }).withMessage('New password must contain at least 8 characters')
  .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
  .withMessage('New password must not exceed 72 bytes')
  .matches(/[a-z]/).withMessage('New password must contain a lowercase letter')
  .matches(/[A-Z]/).withMessage('New password must contain an uppercase letter')
  .matches(/\d/).withMessage('New password must contain a number')
  .matches(/[^A-Za-z0-9]/).withMessage('New password must contain a special character');

const login = [
  body('email').isEmail().withMessage('A valid email is required').normalizeEmail(),
  body('password')
    .isString().withMessage('Password must be a string')
    .notEmpty().withMessage('Password is required')
    .custom((value) => Buffer.byteLength(value, 'utf8') <= 72)
    .withMessage('Password must not exceed 72 bytes'),
];

const changePassword = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
  strongPassword,
];

module.exports = { login, changePassword };
