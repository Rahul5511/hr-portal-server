const bcrypt = require('bcrypt');
const config = require('../config/env');

const hashPassword = (password) => bcrypt.hash(password, config.bcryptSaltRounds);
const comparePassword = (password, hash) => bcrypt.compare(password, hash);

module.exports = { hashPassword, comparePassword };
