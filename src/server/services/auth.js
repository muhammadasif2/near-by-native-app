import { randomUUID } from 'node:crypto';
import { hashPassword, hmac, randomCode, randomToken, sha256, verifyPassword } from '../crypto.js';
import { db } from '../db.js';
import { env } from '../env.js';
import { badRequest, conflict, unauthorized } from '../errors.js';
import { sendCode } from '../mail.js';
import { signAccessToken } from '../session.js';

const CODE_TTL_MINUTES = { EMAIL_VERIFICATION: 60 * 24, PASSWORD_RESET: 30 };
const MAX_CODE_ATTEMPTS = 5;
const invalidCode = () => badRequest('That code is invalid or has expired.');
const expired = () => unauthorized('Your session has expired. Please sign in again.');

let dummyHash;

export function toAuthUser(user) {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    emailVerified: user.emailVerifiedAt !== null,
    displayName: user.profile?.displayName ?? '',
    phone: user.profile?.phone ?? null,
    avatarUrl: user.profile?.avatarUrl ?? null,
    createdAt: user.createdAt.toISOString(),
  };
}

async function createSession(userId, familyId = randomUUID()) {
  const user = await db().user.findUniqueOrThrow({ where: { id: userId }, include: { profile: true } });
  const refreshToken = randomToken();
  const expiresAt = new Date(Date.now() + env().REFRESH_TOKEN_TTL_DAYS * 86_400_000);
  await db().refreshToken.create({ data: { userId, familyId, tokenHash: sha256(refreshToken), expiresAt } });
  return {
    user: toAuthUser(user),
    tokens: { accessToken: await signAccessToken(userId), refreshToken },
  };
}

const revoke = (where) =>
  db().refreshToken.updateMany({ where: { ...where, revokedAt: null }, data: { revokedAt: new Date() } });

export async function register({ email, password, displayName }) {
  let user;
  try {
    user = await db().user.create({
      data: { email, passwordHash: await hashPassword(password), profile: { create: { displayName } } },
    });
  } catch (error) {
    if (error.code === 'P2002') throw conflict('An account with this email already exists.');
    throw error;
  }
  await issueCode(user.id, email, 'EMAIL_VERIFICATION');
  return createSession(user.id);
}

export async function login({ email, password }) {
  const user = await db().user.findUnique({ where: { email } });
  // Verify against a dummy hash for unknown emails so timing does not reveal accounts.
  dummyHash ??= await hashPassword(randomToken());
  const matches = await verifyPassword(password, user?.passwordHash ?? dummyHash);
  if (!user || !matches || !user.active || user.deletedAt) {
    throw unauthorized('Incorrect email or password.');
  }
  return createSession(user.id);
}

export async function refresh(refreshToken) {
  if (!refreshToken) throw expired();
  const stored = await db().refreshToken.findUnique({
    where: { tokenHash: sha256(refreshToken) },
    include: { user: true },
  });
  if (!stored || !stored.user.active || stored.user.deletedAt || stored.expiresAt < new Date()) {
    throw expired();
  }
  // Atomically claim the token. Losing the claim means it was already rotated: possible theft.
  const claimed = await revoke({ id: stored.id });
  if (claimed.count === 0) {
    await revoke({ familyId: stored.familyId });
    throw expired();
  }
  return createSession(stored.userId, stored.familyId);
}

export async function logout(refreshToken) {
  if (!refreshToken) return;
  const stored = await db().refreshToken.findUnique({ where: { tokenHash: sha256(refreshToken) } });
  if (stored) await revoke({ familyId: stored.familyId });
}

async function issueCode(userId, email, type) {
  const code = randomCode();
  await db().$transaction([
    db().authToken.deleteMany({ where: { userId, type } }),
    db().authToken.create({
      data: {
        userId,
        type,
        tokenHash: hmac(code, env().JWT_SECRET),
        expiresAt: new Date(Date.now() + CODE_TTL_MINUTES[type] * 60_000),
      },
    }),
  ]);
  await sendCode(email, type === 'PASSWORD_RESET' ? 'Reset your password' : 'Verify your email', code);
}

async function consumeCode(userId, type, code) {
  const token = await db().authToken.findFirst({
    where: { userId, type, usedAt: null, expiresAt: { gt: new Date() } },
  });
  if (!token) throw invalidCode();
  // Count the attempt before comparing so parallel guesses cannot exceed the limit.
  const allowed = await db().authToken.updateMany({
    where: { id: token.id, usedAt: null, attempts: { lt: MAX_CODE_ATTEMPTS } },
    data: { attempts: { increment: 1 } },
  });
  if (!allowed.count || token.tokenHash !== hmac(code, env().JWT_SECRET)) throw invalidCode();
  await db().authToken.update({ where: { id: token.id }, data: { usedAt: new Date() } });
}

export async function resendVerification(userId) {
  const user = await db().user.findUniqueOrThrow({ where: { id: userId } });
  if (!user.emailVerifiedAt) await issueCode(user.id, user.email, 'EMAIL_VERIFICATION');
}

export async function verifyEmail(userId, code) {
  await consumeCode(userId, 'EMAIL_VERIFICATION', code);
  const user = await db().user.update({
    where: { id: userId },
    data: { emailVerifiedAt: new Date() },
    include: { profile: true },
  });
  return toAuthUser(user);
}

const findActive = (email) => db().user.findFirst({ where: { email, active: true, deletedAt: null } });

/** Always succeeds, so callers cannot probe which emails are registered. */
export async function forgotPassword(email) {
  const user = await findActive(email);
  if (user) await issueCode(user.id, email, 'PASSWORD_RESET');
}

async function setPassword(userId, password) {
  const passwordHash = await hashPassword(password);
  await db().user.update({ where: { id: userId }, data: { passwordHash } });
  await revoke({ userId });
}

export async function resetPassword({ email, code, password }) {
  const user = await findActive(email);
  if (!user) throw invalidCode();
  await consumeCode(user.id, 'PASSWORD_RESET', code);
  await setPassword(user.id, password);
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await db().user.findUniqueOrThrow({ where: { id: userId } });
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    throw badRequest('Your current password is incorrect.');
  }
  await setPassword(userId, newPassword);
  return createSession(userId);
}
