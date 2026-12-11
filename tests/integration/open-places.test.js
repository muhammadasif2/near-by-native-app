import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { GET as details } from '@/app/api/v1/places/details/route';
import { GET as nearby } from '@/app/api/v1/places/nearby/route';
import { GET as search } from '@/app/api/v1/search/route';
import { resetOverpassPause } from '@/server/providers/osm';
import { db } from '@/server/db';
import { client } from './helpers';

const origin = { lat: 24.86, lng: 67.01 };
const near = `lat=${origin.lat}&lng=${origin.lng}`;
const http = client();
const id = (n) => `00000000-0000-4000-8000-00000000000${n}`;
const open = (n, name, offset, categorySlug = 'banks') => ({
  id: id(n),
  name,
  categorySlug,
  latitude: origin.lat + offset,
  longitude: origin.lng,
  country: 'PK',
  phone: '+92000000000',
});

const providerReturns = (elements) =>
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ elements }));

beforeAll(async () => {
  await db().openPlace.createMany({
    data: [open(1, 'Open Bank', 0.003), open(2, 'Shared Bank', 0.005), open(3, 'Estate Office', 0.001, null)],
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  resetOverpassPause();
});
afterAll(async () => {
  await db().openPlace.deleteMany();
  await db().$disconnect();
});

describe('open data places', () => {
  it('joins them with map results, nearest first and without repeats', async () => {
    providerReturns([{ type: 'node', id: 7, lat: origin.lat + 0.0051, lon: origin.lng, tags: { name: 'Shared Bank', amenity: 'bank' } }]);
    const all = await http.call(nearby, `/api/v1/places/nearby?${near}&radius=1000`);
    expect(all.data.items.map((p) => [p.name, p.source])).toEqual([
      ['Estate Office', 'overture'],
      ['Open Bank', 'overture'],
      ['Shared Bank', 'osm'],
    ]);
    expect(all.data.attribution).toContain('Overture');
    const banks = await http.call(nearby, `/api/v1/places/nearby?${near}&radius=1000&category=banks`);
    expect(banks.data.items.map((p) => p.name)).toEqual(['Open Bank', 'Shared Bank']);
  });

  it('finds them by name and opens their details', async () => {
    providerReturns([]);
    const found = await http.call(search, `/api/v1/search?q=estate&${near}`);
    expect(found.data.items.map((p) => p.name)).toEqual(['Estate Office']);
    const place = await http.call(details, `/api/v1/places/details?ref=${found.data.items[0].ref}`);
    expect(place.data).toMatchObject({ name: 'Estate Office', phone: '+92000000000', source: 'overture' });
    const missing = await http.call(details, `/api/v1/places/details?ref=overture:${id(9)}`);
    expect(missing.status).toBe(404);
  });
});
