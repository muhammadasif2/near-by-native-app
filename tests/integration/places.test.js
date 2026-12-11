import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { GET as details } from '@/app/api/v1/places/details/route';
import { GET as nearby } from '@/app/api/v1/places/nearby/route';
import { GET as search } from '@/app/api/v1/search/route';
import { resetOverpassPause } from '@/server/providers/osm';
import { db } from '@/server/db';
import { client } from './helpers';

const origin = { lat: 31.5204, lng: 74.3587 };
const near = `lat=${origin.lat}&lng=${origin.lng}`;
const http = client();

async function addBusiness(name, latitude, categorySlug = 'petrol-pumps') {
  const category = await db().category.findUniqueOrThrow({ where: { slug: categorySlug } });
  return db().business.create({
    data: {
      name,
      categoryId: category.id,
      location: { create: { latitude, longitude: origin.lng, city: 'Lahore' } },
    },
  });
}

const element = (id, name, lat, tags = { amenity: 'fuel' }) => ({
  type: 'node',
  id,
  lat,
  lon: origin.lng,
  tags: { name, ...tags },
});

const providerReturns = (elements) =>
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ elements }));

beforeAll(async () => {
  await db().business.deleteMany();
  // Inserted out of order on purpose.
  await addBusiness('Far Fuel', origin.lat + 0.036); // ~4 km
  await addBusiness('Near Fuel', origin.lat + 0.002); // ~220 m
  await addBusiness('Middle Fuel', origin.lat + 0.014); // ~1.6 km
  await addBusiness('Outside Fuel', origin.lat + 0.2); // ~22 km
});
afterEach(() => {
  vi.restoreAllMocks();
  resetOverpassPause();
});
afterAll(() => db().$disconnect());

describe('nearby search', () => {
  it('returns only places inside the radius, nearest first, using PostGIS', async () => {
    providerReturns([]);
    const result = await http.call(nearby, `/api/v1/places/nearby?${near}&radius=5000`);
    expect(result.data.items.map((p) => p.name)).toEqual(['Near Fuel', 'Middle Fuel', 'Far Fuel']);
    const distances = result.data.items.map((p) => p.distanceMeters);
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
    expect(distances[0]).toBeGreaterThan(200);
    expect(distances[0]).toBeLessThan(240);
  });

  it('respects a smaller radius, a category and pagination', async () => {
    providerReturns([]);
    const small = await http.call(nearby, `/api/v1/places/nearby?${near}&radius=1000`);
    expect(small.data.items).toHaveLength(1);
    const none = await http.call(nearby, `/api/v1/places/nearby?${near}&category=hotels`);
    expect(none.data.items).toEqual([]);
    const second = await http.call(nearby, `/api/v1/places/nearby?${near}&pageSize=2&page=2`);
    expect(second.data.items.map((p) => p.name)).toEqual(['Far Fuel']);
    expect(second.data.meta).toMatchObject({ total: 3, hasMore: false });
  });

  it('merges provider results in distance order and removes duplicates', async () => {
    providerReturns([
      element(1, 'Near Fuel', origin.lat + 0.0021), // same station as ours
      element(2, 'Provider Fuel', origin.lat + 0.008),
      element(2, 'Provider Fuel', origin.lat + 0.008),
      element(3, 'Too Far', origin.lat + 0.3),
    ]);
    const result = await http.call(nearby, `/api/v1/places/nearby?${near}&radius=5000`);
    expect(result.data.items.map((p) => p.name)).toEqual(['Near Fuel', 'Provider Fuel', 'Middle Fuel', 'Far Fuel']);
    expect(result.data.items[0].source).toBe('local');
    expect(result.data.attribution).toMatch(/OpenStreetMap/);
  });

  it.each([
    ['timeout', () => Promise.reject(new DOMException('timed out', 'TimeoutError')), /too long/],
    ['quota', async () => new Response('', { status: 429 }), /busy/],
    ['bad key', async () => new Response('', { status: 403 }), /unavailable/],
    ['outage', async () => new Response('', { status: 502 }), /unavailable/],
  ])('still shows our listings on provider %s', async (_name, reply, warning) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockImplementation(reply);
    const result = await http.call(nearby, `/api/v1/places/nearby?${near}`);
    expect(result.status).toBe(200);
    expect(result.data.items).toHaveLength(3);
    expect(result.data.warning).toMatch(warning);
  });

  it('uses the backup search when the main map server is down', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) =>
      String(url).includes('nominatim')
        ? Response.json([
            { osm_type: 'node', osm_id: 42, lat: '31.5214', lon: '74.3597', name: 'Backup Inn', category: 'tourism', type: 'hotel' },
          ])
        : new Response('', { status: 502 }),
    );
    const result = await http.call(nearby, '/api/v1/places/nearby?lat=31.5208&lng=74.3591&radius=3000&category=hotels');
    expect(result.data.items.map((p) => p.name)).toContain('Backup Inn');
    expect(result.data.warning).toBeNull();
  });

  it.each(['lat=91&lng=0', 'lat=abc&lng=0', 'lat=&lng=', 'lng=74', `${near}&radius=999999`])(
    'rejects invalid input %s',
    async (query) => {
      const result = await http.call(nearby, `/api/v1/places/nearby?${query}`);
      expect(result.status).toBe(400);
      expect(result.error.code).toBe('BAD_REQUEST');
    },
  );
});

describe('text search and details', () => {
  it('finds a category from a phrase and records the search', async () => {
    providerReturns([]);
    const result = await http.call(search, `/api/v1/search?q=${encodeURIComponent('Petrol pump near me')}&${near}`);
    expect(result.data.interpreted.categorySlug).toBe('petrol-pumps');
    expect(result.data.items[0].name).toBe('Near Fuel');
    expect(await db().searchHistory.count({ where: { query: 'petrol pump near me' } })).toBe(1);
  });

  it('looks further for a name that is not nearby, and says so', async () => {
    providerReturns([]);
    const result = await http.call(search, `/api/v1/search?q=${encodeURIComponent('Outside')}&${near}`);
    expect(result.data.items.map((p) => p.name)).toEqual(['Outside Fuel']);
    expect(result.data.warning).toMatch(/further away/);
  });

  it('asks for a place when there is no position', async () => {
    const result = await http.call(search, '/api/v1/search?q=hotel');
    expect(result.data.items).toEqual([]);
    expect(result.data.warning).toMatch(/location/i);
  });

  it('returns details without inventing missing fields', async () => {
    providerReturns([element(7, 'Bare Fuel', origin.lat)]);
    const result = await http.call(details, `/api/v1/places/details?ref=${encodeURIComponent('osm:node/7')}`);
    expect(result.data).toMatchObject({ name: 'Bare Fuel', phone: null, website: null, rating: null, openNow: null });
  });

  it('rejects a malformed reference', async () => {
    const result = await http.call(details, '/api/v1/places/details?ref=osm:node/1);drop');
    expect(result.status).toBe(400);
  });
});
