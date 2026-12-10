import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

// Set before the app reads its environment. No request leaves the machine: fetch is stubbed.
Object.assign(process.env, {
  PLACES_PROVIDER: 'google',
  GOOGLE_MAPS_API_KEY: 'test-server-key',
  NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY: 'test-browser-key',
});

const { GET: nearby } = await import('@/app/api/v1/places/nearby/route');
const { GET: favorites, POST: favorite } = await import('@/app/api/v1/favorites/route');
const { POST: register } = await import('@/app/api/v1/auth/register/route');
const { db } = await import('@/server/db');
const { client } = await import('./helpers');

const place = {
  id: 'ChIJtest_place_0001',
  displayName: { text: 'Google Grill' },
  formattedAddress: 'Main Boulevard, Lahore',
  location: { latitude: 31.5214, longitude: 74.3587 },
  types: ['restaurant', 'food'],
  primaryType: 'restaurant',
  rating: 4.4,
  userRatingCount: 120,
  priceLevel: 'PRICE_LEVEL_MODERATE',
  currentOpeningHours: { openNow: true },
};

let requests;
const google = (reply) =>
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
    requests.push({ url: String(url), init });
    return reply(String(url));
  });

const search = '/api/v1/places/nearby?lat=31.5204&lng=74.3587&radius=2000&category=restaurants';

beforeAll(async () => {
  await db().user.deleteMany();
  await db().business.deleteMany();
});
afterEach(() => vi.restoreAllMocks());
afterAll(() => db().$disconnect());

describe('Google Places provider', () => {
  it('asks for nearby restaurants by distance and maps the answer', async () => {
    requests = [];
    google(() => Response.json({ places: [place] }));
    const result = await client().call(nearby, search);

    expect(result.data.items[0]).toMatchObject({
      ref: `google:${place.id}`,
      name: 'Google Grill',
      categorySlug: 'restaurants',
      rating: 4.4,
      priceLevel: 2,
      openNow: true,
    });
    const [{ url, init }] = requests;
    expect(url).toBe('https://places.googleapis.com/v1/places:searchNearby');
    expect(init.headers['X-Goog-Api-Key']).toBe('test-server-key');
    expect(JSON.parse(init.body)).toMatchObject({
      includedTypes: ['restaurant', 'fast_food_restaurant'],
      rankPreference: 'DISTANCE',
    });
    expect(JSON.stringify(result)).not.toContain('test-server-key');
  });

  it('searches by text for categories Google has no type for', async () => {
    requests = [];
    google(() => Response.json({ places: [] }));
    await client().call(nearby, search.replace('restaurants', 'tyre-shops'));
    expect(requests[0].url).toMatch(/places:searchText$/);
  });

  it('degrades gracefully when the key is refused', async () => {
    requests = [];
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    google(() => Response.json({ error: { message: 'API not enabled' } }, { status: 403 }));
    const result = await client().call(nearby, search);
    expect(result.status).toBe(200);
    expect(result.data.warning).toMatch(/unavailable/);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining('API not enabled'));
  });

  it('stores only the place id for a favorite and reads the rest live', async () => {
    requests = [];
    google(() => Response.json(place));
    const http = client();
    await http.call(register, '/api/v1/auth/register', {
      method: 'POST',
      body: { email: 'g@example.com', password: 'correct-horse-battery', displayName: 'Gee' },
    });
    await http.call(favorite, '/api/v1/favorites', {
      method: 'POST',
      body: { ref: `google:${place.id}` },
    });

    const stored = await db().business.findFirst({ include: { location: true, references: true } });
    expect(stored).toMatchObject({ name: '', location: null });
    expect(stored.references[0].externalId).toBe(place.id);

    const list = await http.call(favorites, '/api/v1/favorites');
    expect(list.data[0].place.name).toBe('Google Grill');
  });
});
