import { randomUUID } from 'node:crypto';
import { hashPassword, randomToken, verifyPassword } from '../crypto.js';
import { db } from '../db.js';
import { badRequest } from '../errors.js';
import { toAuthUser } from './auth.js';
import { refreshRating } from './reviews.js';

export async function getProfile(userId) {
  return toAuthUser(await db().user.findUniqueOrThrow({ where: { id: userId }, include: { profile: true } }));
}

export async function updateProfile(userId, { displayName, phone, avatarUrl }) {
  await db().userProfile.update({
    where: { userId },
    data: {
      displayName,
      phone: phone === '' ? null : phone,
      avatarUrl: avatarUrl === '' ? null : avatarUrl,
    },
  });
  return getProfile(userId);
}

/** Erases personal data and anonymises the account. */
export async function deleteAccount(userId, password) {
  const user = await db().user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await verifyPassword(password, user.passwordHash))) throw badRequest('Your password is incorrect.');
  const reviewed = await db().review.findMany({ where: { userId }, select: { businessId: true } });
  const mine = { where: { userId } };
  await db().$transaction([
    db().favorite.deleteMany(mine),
    db().review.deleteMany(mine),
    db().searchHistory.deleteMany(mine),
    db().userDevice.deleteMany(mine),
    db().notification.deleteMany(mine),
    db().refreshToken.deleteMany(mine),
    db().authToken.deleteMany(mine),
    db().userProfile.update({ ...mine, data: { displayName: 'Deleted user', phone: null, avatarUrl: null } }),
    db().user.update({
      where: { id: userId },
      data: {
        email: `deleted-${randomUUID()}@deleted.invalid`,
        passwordHash: await hashPassword(randomToken()),
        role: 'USER',
        active: false,
        deletedAt: new Date(),
      },
    }),
  ]);
  for (const { businessId } of reviewed) await refreshRating(businessId);
}

export async function searchHistory(userId) {
  const rows = await db().searchHistory.findMany({
    where: { userId, query: { not: null } },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: { query: true },
  });
  return [...new Set(rows.map((row) => row.query))].slice(0, 8);
}

export async function clearSearchHistory(userId) {
  await db().searchHistory.deleteMany({ where: { userId } });
}

export async function notifications(userId) {
  return db().notification.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 50,
    select: { id: true, title: true, body: true, readAt: true, createdAt: true },
  });
}

export async function markNotificationsRead(userId) {
  await db().notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
}
