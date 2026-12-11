import { DEFAULT_RADIUS_METERS, MAX_RADIUS_METERS } from '../../lib/constants.js';
import { parseSearchQuery } from '../../lib/search-query.js';
import { cacheGet, cacheSet } from '../cache.js';
import { db } from '../db.js';
import { env } from '../env.js';
import { HttpError } from '../errors.js';
import { ProviderError } from '../providers/fetch.js';
import { placesProvider } from '../providers/index.js';
import { allCategories } from './categories.js';
import { findLocalNearby, searchPlaces } from './places.js';

export async function geocode(query) {
  const provider = placesProvider();
  if (!provider) return [];
  const key = `geocode:${provider.name}:${query.toLowerCase()}`;
  const cached = await cacheGet(key);
  if (cached) return cached;
  try {
    const results = await provider.geocode(query);
    await cacheSet(key, results, env().PROVIDER_CACHE_TTL_SECONDS * 4);
    return results;
  } catch (error) {
    if (!(error instanceof ProviderError)) throw error;
    throw new HttpError(503, 'Location search is temporarily unavailable.');
  }
}

export async function search({ q, lat, lng, ...filters }, userId) {
  const parsed = parseSearchQuery(q, await allCategories());
  let origin = lat !== undefined && lng !== undefined ? { latitude: lat, longitude: lng } : null;
  let locationLabel = null;
  let warning = null;

  if (parsed.location) {
    const [match] = await geocode(parsed.location);
    if (match) {
      origin = match.coordinates;
      locationLabel = match.label;
    } else {
      warning = `We could not find "${parsed.location}".`;
      origin = null;
    }
  }

  const sort = filters.sort ?? parsed.sort ?? 'distance';
  const interpreted = { text: parsed.text, categorySlug: parsed.categorySlug, locationLabel, origin, sort };

  if (!origin) {
    return {
      items: [],
      warning: warning ?? 'Share your location, or add a place to your search such as "hotel in Lahore".',
      attribution: null,
      meta: { page: 1, pageSize: filters.pageSize, total: 0, hasMore: false },
      interpreted,
    };
  }

  const request = {
    ...filters,
    radius: filters.radius ?? DEFAULT_RADIUS_METERS,
    openNow: filters.openNow || parsed.openNow,
    origin,
    categorySlug: parsed.categorySlug,
    text: parsed.text,
    sort,
  };
  let result = await searchPlaces(request);
  // Someone searching a name wants that place, even when it is beyond the chosen distance.
  if (parsed.text && !result.meta.total && !result.warning && request.radius < MAX_RADIUS_METERS) {
    // "Jinnah Hospital" is one name: map services match it whole, not "Jinnah" among hospitals.
    const whole = parsed.categorySlug && !parsed.location ? { categorySlug: null, text: q.trim() } : {};
    const wider = await searchPlaces({ ...request, ...whole, radius: MAX_RADIUS_METERS });
    if (wider.meta.total) {
      const km = request.radius / 1000;
      result = { ...wider, warning: `Nothing within ${km} km, so these results are further away.` };
    }
  }

  if (filters.page === 1) {
    await db().searchHistory.create({
      data: { userId, query: q.toLowerCase(), categorySlug: parsed.categorySlug, resultCount: result.meta.total },
    });
  }
  return { ...result, interpreted };
}

/**
 * Type-ahead from our own data only: public map services forbid autocomplete traffic.
 */
export async function suggest({ q, lat, lng }) {
  const needle = q.toLowerCase();
  const categories = (await allCategories())
    .filter((c) => [c.name, ...c.keywords].some((term) => term.toLowerCase().includes(needle)))
    .slice(0, 4)
    .map((c) => ({ type: 'category', label: c.name, categorySlug: c.slug }));

  const places =
    lat !== undefined && lng !== undefined
      ? (await findLocalNearby({ origin: { latitude: lat, longitude: lng }, radius: 50000, text: q, limit: 5 })).map(
          (p) => ({ type: 'place', label: p.name, ref: p.ref }),
        )
      : [];
  return [...categories, ...places];
}
