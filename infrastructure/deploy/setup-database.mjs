// Prepares the live database: tables, categories, admin, support email and places.
// Usage: npm run deploy:database   (reads .env.deploy; safe to run again)
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import dotenv from 'dotenv';
import pg from 'pg';

const FILE = '.env.deploy';
const PLACES = '.local/places-PK.jsonl';

if (!existsSync(FILE)) throw new Error(`Copy infrastructure/deploy/env.example to ${FILE} and fill it in.`);
const settings = dotenv.parse(readFileSync(FILE));
const missing = ['DATABASE_URL', 'SEED_ADMIN_EMAIL', 'SEED_ADMIN_PASSWORD', 'SUPPORT_EMAIL'].filter((k) => !settings[k]);
if (missing.length) throw new Error(`Fill these in ${FILE}: ${missing.join(', ')}`);

const { hostname } = new URL(settings.DATABASE_URL);
if (['localhost', '127.0.0.1'].includes(hostname) && !process.env.ALLOW_LOCAL) {
  throw new Error(`${FILE} points at this computer. Use the live database's connection string.`);
}

// Sample listings never go to the live site.
const env = { ...process.env, ...settings, SEED_SAMPLE_DATA: 'false' };
const run = (command, args) => execFileSync(command, args, { env, stdio: 'inherit' });

run('npx', ['prisma', 'migrate', 'deploy']);
run('node', ['prisma/seed.mjs']);

const client = new pg.Client({ connectionString: settings.DATABASE_URL });
await client.connect();
await client.query("UPDATE app_config SET value = $1, updated_at = now() WHERE key = 'support_email'", [
  settings.SUPPORT_EMAIL,
]);
await client.end();

if (existsSync(PLACES)) {
  console.log('Importing places; this can take several minutes…');
  run('node', ['infrastructure/data/import-places.mjs', PLACES]);
} else {
  console.log(`No ${PLACES}: download it first (see README, "Overture Maps"), then run this again.`);
}
console.log('The live database is ready.');
