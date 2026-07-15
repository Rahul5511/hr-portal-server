const config = require('../../config/env');
const authService = require('./auth.service');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/apiResponse');

const cookieName = 'refreshToken';
const cookieBaseOptions = {
  httpOnly: true,
  secure: config.cookie.secure,
  sameSite: config.cookie.sameSite,
  domain: config.cookie.domain,
  path: '/auth',
};

const setRefreshCookie = (res, token, expiresAt) => {
  res.cookie(cookieName, token, {
    ...cookieBaseOptions,
    expires: expiresAt,
  });
};

const readRefreshToken = (req) => req.cookies[cookieName] || req.body?.refreshToken;

const login = asyncHandler(async (req, res) => {
  const { user, accessToken, refreshToken, refreshExpiresAt } = await authService.login(req.body);
  setRefreshCookie(res, refreshToken, refreshExpiresAt);
  sendSuccess(res, {
    message: 'Login successful',
    data: { user, accessToken },
  });
});

const refreshToken = asyncHandler(async (req, res) => {
  const session = await authService.refreshSession(readRefreshToken(req));
  setRefreshCookie(res, session.refreshToken, session.refreshExpiresAt);
  sendSuccess(res, {
    message: 'Token refreshed successfully',
    data: { accessToken: session.accessToken },
  });
});

const logout = asyncHandler(async (req, res) => {
  await authService.logout(readRefreshToken(req));
  res.clearCookie(cookieName, cookieBaseOptions);
  sendSuccess(res, { message: 'Logout successful' });
});

const profile = asyncHandler(async (req, res) => {
  const user = await authService.getProfile(req.user.id);
  sendSuccess(res, { message: 'Profile retrieved successfully', data: { user } });
});

const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(req.user.id, req.body);
  res.clearCookie(cookieName, cookieBaseOptions);
  sendSuccess(res, { message: 'Password changed successfully. Please log in again.' });
});

module.exports = { login, refreshToken, logout, profile, changePassword };
