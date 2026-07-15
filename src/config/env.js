const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const required = ['DATABASE_URL', 'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET'];
const missing = required.filter((key) => !process.env[key]);

if (missing.length > 0) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

const asInteger = (name, fallback, minimum, maximum) => {
  const value = Number(process.env[name] || fallback);
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new Error(`${name} must be an integer between ${minimum} and ${maximum}`);
  }
  return value;
};

const sameSite = (process.env.COOKIE_SAME_SITE || 'lax').toLowerCase();
if (!['lax', 'strict', 'none'].includes(sameSite)) {
  throw new Error('COOKIE_SAME_SITE must be lax, strict, or none');
}

if (sameSite === 'none' && process.env.COOKIE_SECURE !== 'true') {
  throw new Error('COOKIE_SECURE must be true when COOKIE_SAME_SITE is none');
}

const asJwtDuration = (name, fallback) => {
  const value = process.env[name] || fallback;
  if (!/^\d+(ms|s|m|h|d)$/.test(value)) {
    throw new Error(`${name} must use a duration such as 15m, 1h, or 7d`);
  }
  return value;
};

const config = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: asInteger('PORT', 5000, 1, 65535),
  databaseUrl: process.env.DATABASE_URL,
  bcryptSaltRounds: asInteger('BCRYPT_SALT_ROUNDS', 12, 10, 15),
  logFormat: process.env.LOG_FORMAT || (process.env.NODE_ENV === 'production' ? 'combined' : 'dev'),
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET,
    accessExpiresIn: asJwtDuration('JWT_ACCESS_EXPIRES_IN', '15m'),
    refreshSecret: process.env.JWT_REFRESH_SECRET,
    refreshExpiresIn: asJwtDuration('JWT_REFRESH_EXPIRES_IN', '7d'),
    issuer: 'govprep-ai',
    audience: 'govprep-ai-api',
  },
  cookie: {
    secure: process.env.COOKIE_SECURE === 'true',
    sameSite,
    domain: process.env.COOKIE_DOMAIN || undefined,
  },
});

if (config.isProduction) {
  for (const [name, secret] of [
    ['JWT_ACCESS_SECRET', config.jwt.accessSecret],
    ['JWT_REFRESH_SECRET', config.jwt.refreshSecret],
  ]) {
    if (secret.length < 32) throw new Error(`${name} must contain at least 32 characters in production`);
  }
}

module.exports = config;
