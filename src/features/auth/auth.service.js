const jwt = require('jsonwebtoken');
const repository = require('./auth.repository');
const ApiError = require('../../utils/ApiError');
const { comparePassword, hashPassword } = require('../../utils/password');
const {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  getTokenExpiry,
} = require('../../utils/token');

const toPublicUser = (user) => ({
  id: user.id,
  email: user.email,
  fullName: user.fullName,
  role: user.role,
  isActive: user.isActive,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const createSession = async (user) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const refreshExpiresAt = getTokenExpiry(refreshToken);

  await repository.createRefreshToken({
    tokenHash: hashToken(refreshToken),
    userId: user.id,
    expiresAt: refreshExpiresAt,
  });

  return { accessToken, refreshToken, refreshExpiresAt };
};

const login = async ({ email, password }) => {
  const user = await repository.findUserByEmail(email.trim().toLowerCase());
  const passwordMatches = user ? await comparePassword(password, user.passwordHash) : false;

  if (!user || !passwordMatches) throw new ApiError(401, 'Invalid email or password');
  if (!user.isActive) throw new ApiError(403, 'This account is inactive');

  const updatedUser = await repository.updateLastLogin(user.id);
  const session = await createSession(updatedUser);
  return { user: toPublicUser(updatedUser), ...session };
};

const refreshSession = async (rawToken) => {
  if (!rawToken) throw new ApiError(401, 'Refresh token is required');

  let payload;
  try {
    payload = verifyRefreshToken(rawToken);
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) throw new ApiError(401, 'Refresh token has expired');
    throw new ApiError(401, 'Invalid refresh token');
  }

  if (payload.type !== 'refresh') throw new ApiError(401, 'Invalid refresh token');

  const storedToken = await repository.findRefreshToken(hashToken(rawToken));
  if (!storedToken || storedToken.userId !== payload.sub) {
    throw new ApiError(401, 'Refresh token is not recognized');
  }
  if (storedToken.revokedAt || storedToken.expiresAt <= new Date()) {
    await repository.revokeAllUserTokens(storedToken.userId);
    throw new ApiError(401, 'Refresh token is no longer valid');
  }
  if (!storedToken.user.isActive) {
    await repository.revokeAllUserTokens(storedToken.userId);
    throw new ApiError(403, 'This account is inactive');
  }

  const accessToken = signAccessToken(storedToken.user);
  const refreshToken = signRefreshToken(storedToken.user);
  const refreshExpiresAt = getTokenExpiry(refreshToken);
  const replacement = await repository.rotateRefreshToken(storedToken.id, {
    tokenHash: hashToken(refreshToken),
    userId: storedToken.userId,
    expiresAt: refreshExpiresAt,
  });

  if (!replacement) throw new ApiError(401, 'Refresh token was already used');
  return { accessToken, refreshToken, refreshExpiresAt };
};

const logout = async (rawToken) => {
  if (rawToken) await repository.revokeRefreshToken(hashToken(rawToken));
};

const getProfile = async (userId) => {
  const user = await repository.findUserById(userId);
  if (!user) throw new ApiError(404, 'User not found');
  if (!user.isActive) throw new ApiError(403, 'This account is inactive');
  return toPublicUser(user);
};

const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await repository.findUserById(userId);
  if (!user) throw new ApiError(404, 'User not found');

  const userWithPassword = await repository.findUserByEmail(user.email);
  if (!await comparePassword(currentPassword, userWithPassword.passwordHash)) {
    throw new ApiError(400, 'Current password is incorrect');
  }
  if (await comparePassword(newPassword, userWithPassword.passwordHash)) {
    throw new ApiError(400, 'New password must be different from the current password');
  }

  const passwordHash = await hashPassword(newPassword);
  await repository.changePassword(userId, passwordHash);
};

module.exports = { login, refreshSession, logout, getProfile, changePassword };
