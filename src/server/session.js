import { jwtVerify, SignJWT } from 'jose';
import { db } from './db.js';
import { env } from './env.js';

export const ACCESS_COOKIE = 'nn_access';
export const REFRESH_COOKIE = 'nn_refresh';
const REFRESH_PATH = '/api/v1/auth';

const secret = () => new TextEncoder().encode(env().JWT_SECRET);

export function signAccessToken(userId) {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime(`${env().ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(secret());
}

/** Role and status are read from the database so changes apply immediately. */
export async function userFromToken(token) {
  if (!token) return null;
  let userId;
  try {
    ({ sub: userId } = (await jwtVerify(token, secret(), { algorithms: ['HS256'] })).payload);
  } catch {
    return null;
  }
  return db().user.findFirst({
    where: { id: userId, active: true, deletedAt: null },
    select: { id: true, role: true, email: true },
  });
}

function cookieOptions(maxAge, path) {
  const { NODE_ENV, COOKIE_SECURE } = env();
  const secure = COOKIE_SECURE ? COOKIE_SECURE === 'true' : NODE_ENV === 'production';
  return { httpOnly: true, sameSite: 'lax', secure, path, maxAge };
}

/** Tokens live only in httpOnly cookies, out of reach of page scripts. */
export function setSessionCookies(response, { accessToken, refreshToken }) {
  const config = env();
  response.cookies.set(ACCESS_COOKIE, accessToken, cookieOptions(config.ACCESS_TOKEN_TTL_SECONDS, '/'));
  response.cookies.set(
    REFRESH_COOKIE,
    refreshToken,
    cookieOptions(config.REFRESH_TOKEN_TTL_DAYS * 86400, REFRESH_PATH),
  );
}

export function clearSessionCookies(response) {
  response.cookies.set(ACCESS_COOKIE, '', cookieOptions(0, '/'));
  response.cookies.set(REFRESH_COOKIE, '', cookieOptions(0, REFRESH_PATH));
}
