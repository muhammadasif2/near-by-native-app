// Loads a file made by download-places.py into the open_places table.
// Usage: node infrastructure/data/import-places.mjs .local/places-PK.jsonl
import 'dotenv/config';
import { createReadStream } from 'node:fs';
import { createInterface } from 'node:readline';
import pg from 'pg';
import { toOpenPlace } from '../../src/lib/overture.js';

const file = process.argv[2];
if (!file) throw new Error('Give the path of the downloaded .jsonl file.');

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const cleared = new Set();
let batch = [];
let imported = 0;
let skipped = 0;

async function flush() {
  if (!batch.length) return;
  for (const country of new Set(batch.map((row) => row.country))) {
    if (cleared.has(country)) continue;
    await client.query('DELETE FROM open_places WHERE country = $1', [country]);
    cleared.add(country);
  }
  const result = await client.query(
    `INSERT INTO open_places (id, name, category_slug, latitude, longitude, address, city, country, postal_code, phone, website)
     SELECT id, name, category_slug, latitude, longitude, address, city, country, postal_code, phone, website
     FROM json_populate_recordset(NULL::open_places, $1::json)
     ON CONFLICT (id) DO NOTHING`,
    [JSON.stringify(batch)],
  );
  imported += result.rowCount;
  batch = [];
}

try {
  // All or nothing: a failed import leaves the previous data in place.
  await client.query('BEGIN');
  for await (const line of createInterface({ input: createReadStream(file), crlfDelay: Infinity })) {
    if (!line) continue;
    const row = toOpenPlace(JSON.parse(line));
    if (!row) {
      skipped += 1;
      continue;
    }
    batch.push(row);
    if (batch.length === 2000) await flush();
  }
  await flush();
  await client.query('COMMIT');
  await client.query('ANALYZE open_places');
  console.log(`Imported ${imported} places, skipped ${skipped}.`);
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  await client.end();
}
