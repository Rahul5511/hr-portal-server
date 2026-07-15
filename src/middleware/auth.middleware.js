const jwt = require('jsonwebtoken');
const repository = require('../features/auth/auth.repository');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyAccessToken } = require('../utils/token');

const authenticate = asyncHandler(async (req, _res, next) => {
  const authorization = req.get('authorization');
  if (!authorization || !authorization.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication is required');
  }

  const token = authorization.slice(7).trim();
  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) throw new ApiError(401, 'Access token has expired');
    throw new ApiError(401, 'Invalid access token');
  }

  if (payload.type !== 'access') throw new ApiError(401, 'Invalid access token');
  const user = await repository.findUserById(payload.sub);
  if (!user) throw new ApiError(401, 'User no longer exists');
  if (!user.isActive) throw new ApiError(403, 'This account is inactive');

  req.user = user;
  next();
});

module.exports = authenticate;
