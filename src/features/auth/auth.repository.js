const prisma = require('../../config/database');

const publicUserSelect = {
  id: true,
  email: true,
  fullName: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
};

const findUserByEmail = (email) => prisma.user.findUnique({ where: { email } });

const findUserById = (id) => prisma.user.findUnique({
  where: { id },
  select: publicUserSelect,
});

const updateLastLogin = (id) => prisma.user.update({
  where: { id },
  data: { lastLoginAt: new Date() },
  select: publicUserSelect,
});

const createRefreshToken = (data) => prisma.refreshToken.create({ data });

const findRefreshToken = (tokenHash) => prisma.refreshToken.findUnique({
  where: { tokenHash },
  include: { user: true },
});

const rotateRefreshToken = async (currentTokenId, replacement) => prisma.$transaction(async (tx) => {
  const revoked = await tx.refreshToken.updateMany({
    where: { id: currentTokenId, revokedAt: null },
    data: { revokedAt: new Date() },
  });

  if (revoked.count !== 1) return null;
  return tx.refreshToken.create({ data: replacement });
});

const revokeRefreshToken = (tokenHash) => prisma.refreshToken.updateMany({
  where: { tokenHash, revokedAt: null },
  data: { revokedAt: new Date() },
});

const revokeAllUserTokens = (userId) => prisma.refreshToken.updateMany({
  where: { userId, revokedAt: null },
  data: { revokedAt: new Date() },
});

const changePassword = (userId, passwordHash) => prisma.$transaction([
  prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
    select: publicUserSelect,
  }),
  prisma.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  }),
]);

module.exports = {
  findUserByEmail,
  findUserById,
  updateLastLogin,
  createRefreshToken,
  findRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
  revokeAllUserTokens,
  changePassword,
};
