const express = require('express');
const { body } = require('express-validator');
const controller = require('./auth.controller');
const validation = require('./auth.validation');
const authenticate = require('../../middleware/auth.middleware');
const validate = require('../../middleware/validate.middleware');

const router = express.Router();
const optionalRefreshToken = body('refreshToken')
  .optional()
  .isString().notEmpty().withMessage('Refresh token must be a non-empty string');

router.post('/login', validation.login, validate, controller.login);
router.post('/logout', optionalRefreshToken, validate, controller.logout);
router.post('/refresh-token', optionalRefreshToken, validate, controller.refreshToken);
router.get('/profile', authenticate, controller.profile);
router.put('/change-password', authenticate, validation.changePassword, validate, controller.changePassword);

module.exports = router;
