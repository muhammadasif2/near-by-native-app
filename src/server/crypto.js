import { argon2, createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const argon2Async = promisify(argon2);

// OWASP baseline for Argon2id: 19 MiB, 2 iterations, 1 lane.
const PARAMS = { memory: 19456, passes: 2, parallelism: 1, tagLength: 32 };

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await argon2Async('argon2id', { message: password, nonce: salt, ...PARAMS });
  const { memory, passes, parallelism } = PARAMS;
  return ['argon2id', memory, passes, parallelism, salt.toString('base64url'), key.toString('base64url')].join('$');
}

export async function verifyPassword(password, stored) {
  const [algorithm, memory, passes, parallelism, salt, hash] = stored.split('$');
  if (algorithm !== 'argon2id' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'base64url');
  const actual = await argon2Async('argon2id', {
    message: password,
    nonce: Buffer.from(salt, 'base64url'),
    memory: Number(memory),
    passes: Number(passes),
    parallelism: Number(parallelism),
    tagLength: expected.length,
  });
  return timingSafeEqual(actual, expected);
}

export const randomToken = () => randomBytes(48).toString('base64url');
export const sha256 = (value) => createHash('sha256').update(value).digest('hex');
export const randomCode = () => randomInt(0, 1_000_000).toString().padStart(6, '0');
/** Keyed digest for short codes, so a database leak alone cannot brute-force them. */
export const hmac = (value, secret) => createHmac('sha256', secret).update(value).digest('hex');
