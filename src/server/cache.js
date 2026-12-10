import Redis from 'ioredis';
import { env } from './env.js';

const MEMORY_LIMIT = 1000;
const state = (globalThis.nearbyCache ??= { redis: undefined, memory: new Map() });

function redis() {
  if (state.redis === undefined) {
    const url = env().REDIS_URL;
    state.redis = url ? new Redis(url, { maxRetriesPerRequest: 1 }) : null;
    state.redis?.on('error', (error) => console.warn(`Redis unavailable: ${error.message}`));
  }
  return state.redis;
}

function remember(key, value, expiresAt) {
  if (state.memory.size >= MEMORY_LIMIT) state.memory.delete(state.memory.keys().next().value);
  state.memory.set(key, { value, expiresAt });
}

function recall(key) {
  const entry = state.memory.get(key);
  if (entry && entry.expiresAt > Date.now()) return entry;
  state.memory.delete(key);
  return null;
}

/** Redis when configured, otherwise in-process memory. Cache failures never fail a request. */
export async function cacheGet(key) {
  try {
    if (redis()) {
      const raw = await redis().get(key);
      return raw ? JSON.parse(raw) : null;
    }
  } catch {
    return null;
  }
  return recall(key)?.value ?? null;
}

export async function cacheSet(key, value, ttlSeconds) {
  if (ttlSeconds <= 0) return;
  try {
    if (redis()) await redis().set(key, JSON.stringify(value), 'EX', ttlSeconds);
    else remember(key, value, Date.now() + ttlSeconds * 1000);
  } catch {
    // Ignore: the next request simply misses the cache.
  }
}

/** Fixed-window counter used for rate limiting. */
export async function increment(key, windowSeconds) {
  try {
    if (redis()) {
      const [[, count]] = await redis().multi().incr(key).expire(key, windowSeconds, 'NX').exec();
      return count;
    }
  } catch {
    // Fall through to memory so limits still apply while Redis is down.
  }
  const entry = recall(key);
  const count = (entry?.value ?? 0) + 1;
  remember(key, count, entry?.expiresAt ?? Date.now() + windowSeconds * 1000);
  return count;
}
