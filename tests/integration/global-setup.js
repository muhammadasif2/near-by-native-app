import { execFileSync } from 'node:child_process';
import 'dotenv/config';
import pg from 'pg';

/** Recreates the test schema from the real migrations, then seeds categories. */
export default async function setup() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || url === process.env.DATABASE_URL || !new URL(url).pathname.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL must point to a separate database whose name ends in _test.');
  }
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  await client.query('DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public;');
  await client.end();
  const env = { ...process.env, DATABASE_URL: url, SEED_SAMPLE_DATA: 'false', SEED_ADMIN_EMAIL: '' };
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], { env, stdio: 'pipe' });
  execFileSync('node', ['prisma/seed.mjs'], { env, stdio: 'pipe' });
}
