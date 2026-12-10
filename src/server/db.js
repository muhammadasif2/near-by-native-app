import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import { env } from './env.js';

/** One client per process, kept across hot reloads. */
export function db() {
  globalThis.nearbyPrisma ??= new PrismaClient({
    adapter: new PrismaPg({ connectionString: env().DATABASE_URL }),
  });
  return globalThis.nearbyPrisma;
}
