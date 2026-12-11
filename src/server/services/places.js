import { Prisma } from '@prisma/client';
import { DEFAULT_RADIUS_METERS } from '../../lib/constants.js';
import { distanceMeters } from '../../lib/geo.js';
import { isOpenNow } from '../../lib/hours.js';
import { dedupePlaces, filterPlaces, sortPlaces } from '../../lib/places.js';
import { cacheGet, cacheSet } from '../cache.js';
import { db } from '../db.js';
import { env } from '../env.js';
import { notFound, HttpError } from '../errors.js';
import { providerMessage, ProviderError } from '../providers/fetch.js';
import { placesProvider } from '../providers/index.js';
import { allCategories } from './categories.js';
import { findOpenNearby, getOpenPlace, OPEN_SOURCE } from './open-places.js';

const include = {
  location: true,
  category: true,
  hours: { orderBy: [{ dayOfWeek: 'asc' }, { opensAt: 'asc' }] },
  images: { orderBy: { sortOrder: 'asc' } },
  references: true,
};

/** A listing's public reference: provider shells keep the provider's stable id. */
function refFor(business) {
  const external = business.ownedByApp ? null : business.references?.[0];
  return external ? `${external.provider}:${external.externalId}` : `local:${business.id}`;
}

export function businessSummary(business, origin = null) {
  const { location } = business;
  const coordinates = { latitude: location.latitude, longitude: location.longitude };
  return {
    ref: refFor(business),
    source: business.ownedByApp ? 'local' : (business.references?.[0]?.provider ?? 'local'),
    name: business.name,
    categorySlug: business.category?.slug ?? null,
    coordinates,
    address: {
      formatted: [location.address, location.city].filter(Boolean).join(', ') || null,
      city: location.city || null,
      state: location.state,
      country: location.country || null,
      postalCode: location.postalCode,
    },
    distanceMeters: origin ? distanceMeters(origin, coordinates) : null,
    rating: business.ratingAverage,
    ratingCount: business.ratingCount,
    priceLevel: business.priceLevel,
    openNow: isOpenNow(business.hours, business.timezone),
    imageUrl: business.images?.[0]?.url ?? null,
    featured: business.featured,
  };
}

const likePattern = (text) => `%${text.replace(/[\\%_]/g, '\\$&')}%`;

/** Application-owned listings within the radius, using the PostGIS spatial index. */
export async function findLocalNearby({ origin, radius, categorySlug, text, limit = 500 }) {
  const point = Prisma.sql`ST_SetSRID(ST_MakePoint(${origin.longitude}::float8, ${origin.latitude}::float8), 4326)::geography`;
  const conditions = [
    Prisma.sql`b.owned_by_app AND b.active AND b.deleted_at IS NULL`,
    Prisma.sql`ST_DWithin(l.geog, ${point}, ${radius}::float8)`,
  ];
  if (categorySlug) conditions.push(Prisma.sql`c.slug = ${categorySlug}`);
  if (text) {
    const like = likePattern(text);
    conditions.push(
      Prisma.sql`(b.name ILIKE ${like} OR b.description ILIKE ${like} OR l.address ILIKE ${like} OR l.city ILIKE ${like})`,
    );
  }
  const rows = await db().$queryRaw`
    SELECT b.id::text AS id, ST_Distance(l.geog, ${point}) AS distance
    FROM businesses b
    JOIN business_locations l ON l.business_id = b.id
    LEFT JOIN categories c ON c.id = b.category_id
    WHERE ${Prisma.join(conditions, ' AND ')}
    ORDER BY distance ASC, b.id ASC
    LIMIT ${limit}`;
  const businesses = await db().business.findMany({
    where: { id: { in: rows.map((row) => row.id) } },
    include,
  });
  const byId = new Map(businesses.map((b) => [b.id, b]));
  return rows.map((row) => ({
    ...businessSummary(byId.get(row.id)),
    distanceMeters: row.distance,
  }));
}

/**
 * Provider results, cached on a ~110 m grid so small map movements reuse a response.
 * Distances are always recomputed from the caller's exact position.
 */
async function findExternal({ origin, radius, categorySlug, text }) {
  const provider = placesProvider();
  if (!provider) return [];
  const categories = await allCategories();
  const grid = { latitude: +origin.latitude.toFixed(3), longitude: +origin.longitude.toFixed(3) };
  const key = `places:${provider.name}:${grid.latitude},${grid.longitude}:${radius}:${categorySlug ?? ''}:${text?.toLowerCase() ?? ''}`;

  let places = provider.cacheable ? await cacheGet(key) : null;
  if (!places) {
    const request = { origin: grid, radius: radius + 100, categories, categorySlug };
    places = text
      ? await provider.searchByText({ ...request, query: text })
      : await provider.searchNearby(request);
    if (text && categorySlug) places = places.filter((p) => p.categorySlug === categorySlug);
    if (provider.cacheable) await cacheSet(key, places, env().PROVIDER_CACHE_TTL_SECONDS);
  }
  return places
    .map((place) => ({ ...toSummary(place), distanceMeters: distanceMeters(origin, place.coordinates) }))
    .filter((place) => place.distanceMeters <= radius);
}

function toSummary(place) {
  const { ref, source, name, categorySlug, coordinates, address, openNow, rating, ratingCount, priceLevel, imageUrl } = place;
  return { ref, source, name, categorySlug, coordinates, address, openNow, rating, ratingCount, priceLevel, imageUrl, featured: false };
}

/** Folds what the application knows about provider places into the provider results. */
async function applyReferences(places) {
  if (!places.length) return places;
  const references = await db().externalPlaceReference.findMany({
    where: { OR: places.map((p) => ({ provider: p.source, externalId: p.ref.slice(p.source.length + 1) })) },
    include: { business: true },
  });
  const byRef = new Map(references.map((r) => [`${r.provider}:${r.externalId}`, r.business]));
  return places.flatMap((place) => {
    const business = byRef.get(place.ref);
    if (!business) return [place];
    // Claimed by an application listing (shown from our own data) or removed by an admin.
    if (business.ownedByApp || !business.active || business.deletedAt) return [];
    const rated = business.ratingAverage
      ? { rating: business.ratingAverage, ratingCount: business.ratingCount }
      : {};
    return [{ ...place, ...rated, featured: business.featured }];
  });
}

export async function searchPlaces(params) {
  const {
    origin,
    radius = DEFAULT_RADIUS_METERS,
    categorySlug = null,
    text = null,
    sort = 'distance',
    page = 1,
    pageSize = 20,
  } = params;

  const local = await findLocalNearby({ origin, radius, categorySlug, text });
  let external = [];
  let warning = null;
  try {
    external = await applyReferences(await findExternal({ origin, radius, categorySlug, text }));
  } catch (error) {
    if (!(error instanceof ProviderError)) throw error;
    console.warn(`Places provider failed (${error.kind}): ${error.message}`);
    warning = providerMessage(error);
  }

  // Our own copy of open data fills gaps, and still answers when the map service is down.
  const open = await applyReferences(await findOpenNearby({ origin, radius, categorySlug, text }));

  const merged = filterPlaces(dedupePlaces([...local, ...external, ...open]), params);
  const sorted = sortPlaces(merged, sort);
  const start = (page - 1) * pageSize;
  return {
    items: sorted.slice(start, start + pageSize),
    warning,
    attribution:
      [external.length && placesProvider().attribution, open.length && OPEN_SOURCE.attribution]
        .filter(Boolean)
        .join(', ') || null,
    meta: { page, pageSize, total: sorted.length, hasMore: start + pageSize < sorted.length },
  };
}

export async function externalDetails(ref) {
  const provider = placesProvider();
  const [source, externalId] = ref.split(':');
  if (source === OPEN_SOURCE.name) {
    const place = await getOpenPlace(externalId);
    if (!place) throw notFound('This place is no longer available.');
    return { place, provider: OPEN_SOURCE };
  }
  if (!provider || provider.name !== source) throw notFound('This place is no longer available.');
  const key = `place:${ref}`;
  let place = provider.cacheable ? await cacheGet(key) : null;
  if (!place) {
    try {
      place = await provider.getPlaceDetails(externalId, await allCategories());
    } catch (error) {
      if (!(error instanceof ProviderError)) throw error;
      throw new HttpError(503, 'Details for this place are temporarily unavailable.');
    }
    if (!place) throw notFound('This place is no longer available.');
    if (provider.cacheable) await cacheSet(key, place, env().PROVIDER_CACHE_TTL_SECONDS);
  }
  return { place, provider };
}

export async function getPlaceDetails(ref, origin = null) {
  const [source, id] = ref.split(':');
  if (source === 'local') {
    const business = await db().business.findFirst({
      where: { id, active: true, deletedAt: null, ownedByApp: true },
      include,
    });
    if (!business?.location) throw notFound('This place is no longer available.');
    return {
      ...businessSummary(business, origin),
      businessId: business.id,
      description: business.description,
      phone: business.phone,
      website: business.website,
      photos: business.images.map((image) => ({ url: image.url, attribution: null })),
      hours: business.hours.map(({ dayOfWeek, opensAt, closesAt }) => ({ dayOfWeek, opensAt, closesAt })),
      hoursText: [],
      attribution: null,
    };
  }

  const { place, provider } = await externalDetails(ref);
  const reference = await db().externalPlaceReference.findUnique({
    where: { provider_externalId: { provider: source, externalId: id } },
    include: { business: true },
  });
  const business = reference?.business;
  if (business && (!business.active || business.deletedAt)) {
    throw notFound('This place is no longer available.');
  }
  return {
    ...toSummary(place),
    distanceMeters: origin ? distanceMeters(origin, place.coordinates) : null,
    // Our own reviews take precedence; otherwise show the provider's rating, if any.
    rating: business?.ratingAverage ?? place.rating,
    ratingCount: business?.ratingAverage ? business.ratingCount : place.ratingCount,
    businessId: business?.id ?? null,
    description: place.description,
    phone: place.phone,
    website: place.website,
    photos: place.photos ?? [],
    hours: [],
    hoursText: place.hoursText,
    attribution: provider.attribution,
  };
}

/** The business id already linked to a reference, or null. */
export async function findBusinessId(ref) {
  const [source, id] = ref.split(':');
  if (source === 'local') {
    const business = await db().business.findFirst({
      where: { id, active: true, deletedAt: null },
      select: { id: true },
    });
    return business?.id ?? null;
  }
  const reference = await db().externalPlaceReference.findUnique({
    where: { provider_externalId: { provider: source, externalId: id } },
    select: { businessId: true },
  });
  return reference?.businessId ?? null;
}

/**
 * Gives a place a stable application identity before it is favorited or reviewed.
 * External places are verified with the provider first, so ids cannot be made up.
 */
export async function ensureBusiness(ref) {
  const existing = await findBusinessId(ref);
  if (existing) return existing;
  const [source, externalId] = ref.split(':');
  if (source === 'local') throw notFound('This place is no longer available.');

  const { place, provider } = await externalDetails(ref);
  const category = (await allCategories()).find((c) => c.slug === place.categorySlug);
  // Where the provider's terms forbid storing content, only its place id is kept.
  const snapshot = provider.cacheable
    ? {
        name: place.name,
        location: {
          create: {
            latitude: place.coordinates.latitude,
            longitude: place.coordinates.longitude,
            address: place.address.formatted ?? '',
            city: place.address.city ?? '',
            country: place.address.country ?? '',
          },
        },
      }
    : { name: '' };
  try {
    const business = await db().business.create({
      data: {
        ...snapshot,
        ownedByApp: false,
        categoryId: category?.id,
        references: { create: { provider: source, externalId } },
      },
      select: { id: true },
    });
    return business.id;
  } catch (error) {
    // Another request created the same reference first.
    if (error.code === 'P2002') return findBusinessId(ref);
    throw error;
  }
}
