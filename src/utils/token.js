const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const config = require('../config/env');

const baseOptions = {
  issuer: config.jwt.issuer,
  audience: config.jwt.audience,
};

const signAccessToken = (user) => jwt.sign(
  { role: user.role, type: 'access' },
  config.jwt.accessSecret,
  { ...baseOptions, subject: user.id, expiresIn: config.jwt.accessExpiresIn },
);

const signRefreshToken = (user) => jwt.sign(
  { type: 'refresh' },
  config.jwt.refreshSecret,
  {
    ...baseOptions,
    subject: user.id,
    jwtid: crypto.randomUUID(),
    expiresIn: config.jwt.refreshExpiresIn,
  },
);

const verifyAccessToken = (token) => jwt.verify(token, config.jwt.accessSecret, {
  ...baseOptions,
  algorithms: ['HS256'],
});

const verifyRefreshToken = (token) => jwt.verify(token, config.jwt.refreshSecret, {
  ...baseOptions,
  algorithms: ['HS256'],
});

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

const getTokenExpiry = (token) => {
  const decoded = jwt.decode(token);
  if (!decoded || typeof decoded.exp !== 'number') throw new Error('Token expiry is unavailable');
  return new Date(decoded.exp * 1000);
};

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  hashToken,
  getTokenExpiry,
};
