import { env } from '../env.js';
import { providerJson, ProviderError } from './fetch.js';

const RESULT_CAP = 400;
const POI_KEYS = ['amenity', 'shop', 'tourism', 'leisure', 'craft', 'aeroway', 'railway', 'highway', 'office'];

const escapeValue = (value) => value.replace(/["\\]/g, '\\$&');
export const escapeRegex = (value) => escapeValue(value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

/** "amenity=place_of_worship&religion=muslim" becomes two required tag filters. */
const tagFilter = (spec) =>
  spec
    .split('&')
    .map((pair) => {
      const [key, value] = pair.split('=');
      return `["${escapeValue(key)}"="${escapeValue(value)}"]`;
    })
    .join('');

export function categoryFor(tags, categories) {
  const match = categories.find((category) =>
    category.osmTags.some((spec) =>
      spec.split('&').every((pair) => {
        const [key, value] = pair.split('=');
        return tags[key]?.split(';').includes(value);
      }),
    ),
  );
  return match?.slug ?? null;
}

/** Converts an Overpass element; returns null for anything without a name or position. */
export function toPlace(element, categories) {
  const tags = element.tags ?? {};
  const latitude = element.lat ?? element.center?.lat;
  const longitude = element.lon ?? element.center?.lon;
  const categorySlug = categoryFor(tags, categories);
  const category = categories.find((c) => c.slug === categorySlug);
  const name = tags['name:en'] ?? tags.name ?? tags.brand ?? tags.operator;
  if (latitude === undefined || longitude === undefined || (!name && !category)) return null;

  const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
  const city = tags['addr:city'] ?? null;
  const formatted = tags['addr:full'] ?? ([street, city].filter(Boolean).join(', ') || null);
  const website = tags.website ?? tags['contact:website'];
  const hours = tags.opening_hours ?? null;

  return {
    ref: `osm:${element.type}/${element.id}`,
    source: 'osm',
    externalId: `${element.type}/${element.id}`,
    // Unnamed features (e.g. an ATM) are labelled by their category, not invented names.
    name: name ?? category.name,
    categorySlug,
    coordinates: { latitude, longitude },
    address: {
      formatted,
      city,
      state: tags['addr:state'] ?? tags['addr:province'] ?? null,
      country: tags['addr:country'] ?? null,
      postalCode: tags['addr:postcode'] ?? null,
    },
    phone: tags.phone ?? tags['contact:phone'] ?? null,
    website: /^https?:\/\//i.test(website ?? '') ? website : null,
    description: tags.description ?? null,
    // Without the place's timezone only "24/7" is a reliable open-now signal.
    openNow: hours === '24/7' ? true : null,
    hoursText: hours ? hours.split(';').map((line) => line.trim()).filter(Boolean) : [],
    rating: null,
    ratingCount: 0,
    priceLevel: null,
    imageUrl: null,
  };
}

// A failing Overpass is skipped for a while, so searches go straight to the backup.
const OVERPASS_PAUSE_MS = 5 * 60_000;
let overpassPausedUntil = 0;
export const resetOverpassPause = () => {
  overpassPausedUntil = 0;
};

async function overpass(query) {
  if (Date.now() < overpassPausedUntil) {
    throw new ProviderError('unavailable', 'Overpass is paused after a recent failure');
  }
  const servers = env().OVERPASS_URL.split(',').map((server) => server.trim());
  let failure;
  for (const server of servers) {
    try {
      const data = await providerJson(server, {
        method: 'POST',
        // Give up early: Nominatim is waiting as a backup.
        timeoutMs: Math.min(6000, env().PROVIDER_TIMEOUT_MS),
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ data: query }).toString(),
      });
      return data.elements ?? [];
    } catch (error) {
      failure = error;
    }
  }
  overpassPausedUntil = Date.now() + OVERPASS_PAUSE_MS;
  throw failure;
}

/** Nominatim allows at most one request per second. */
let nominatimQueue = Promise.resolve();
function nominatim(path) {
  const run = nominatimQueue.then(() => providerJson(`${env().NOMINATIM_URL}${path}`));
  nominatimQueue = run
    .catch(() => {})
    .then(() => new Promise((resolve) => setTimeout(resolve, 1000)));
  return run;
}

/**
 * Overpass returns results unordered, so a capped response may omit the nearest ones.
 * Shrink the radius until the result set is complete.
 */
async function around(filters, origin, radius, categories) {
  let current = Math.round(radius);
  for (;;) {
    const area = `(around:${current},${origin.latitude},${origin.longitude})`;
    const body = filters.map((filter) => `nwr${filter}${area};`).join('');
    const elements = await overpass(`[out:json][timeout:20];(${body});out center tags ${RESULT_CAP};`);
    if (elements.length < RESULT_CAP || current <= 500) {
      return elements.map((e) => toPlace(e, categories)).filter(Boolean);
    }
    current = Math.max(500, Math.round(current / 3));
  }
}

/** Reshapes a Nominatim result into the element form toPlace reads. */
function fromNominatim(row) {
  const address = row.address ?? {};
  return {
    type: row.osm_type,
    id: row.osm_id,
    lat: Number(row.lat),
    lon: Number(row.lon),
    tags: {
      'addr:street': address.road,
      'addr:city': address.city ?? address.town ?? address.village,
      'addr:country': address.country,
      'addr:postcode': address.postcode,
      ...row.extratags,
      ...(row.name && { name: row.name }),
      [row.category]: row.type,
    },
  };
}

const DETAIL_PARAMS = 'format=jsonv2&addressdetails=1&extratags=1&accept-language=en';
// Searched when no category is chosen, to stay within Nominatim's request limit.
const MAIN_TAGS = ['amenity=restaurant', 'amenity=fuel', 'tourism=hotel'];

/** Backup for when Overpass is down: fewer results (40 per tag), same OpenStreetMap data. */
async function nominatimAround(queries, origin, radius, categories) {
  const dLat = radius / 111_320;
  const dLng = dLat / Math.max(0.1, Math.cos((origin.latitude * Math.PI) / 180));
  const box = [origin.longitude - dLng, origin.latitude + dLat, origin.longitude + dLng, origin.latitude - dLat];
  const places = new Map();
  for (const q of queries) {
    const rows = await nominatim(
      `/search?${DETAIL_PARAMS}&limit=40&bounded=1&viewbox=${box.join(',')}&q=${encodeURIComponent(q)}`,
    );
    for (const row of rows) {
      const place = toPlace(fromNominatim(row), categories);
      if (place) places.set(place.ref, place);
    }
  }
  return [...places.values()];
}

/** Runs the backup after a provider failure; reports the first error if both fail. */
async function withBackup(primary, backup) {
  try {
    return await primary();
  } catch (error) {
    if (!(error instanceof ProviderError)) throw error;
    console.warn(`Map server failed (${error.kind}); trying the backup.`);
    try {
      return await backup();
    } catch {
      throw error;
    }
  }
}

/** Implements the places provider interface: searchNearby, searchByText, getPlaceDetails, geocode. */
export const osmProvider = {
  name: 'osm',
  attribution: '© OpenStreetMap contributors',
  /** ODbL permits caching and storing with attribution. */
  cacheable: true,

  async searchNearby({ origin, radius, categories, categorySlug }) {
    const wanted = categorySlug ? categories.filter((c) => c.slug === categorySlug) : categories;
    const filters = [...new Set(wanted.flatMap((c) => c.osmTags))].map(tagFilter);
    if (!filters.length) return [];
    // A compound tag such as "amenity=x&religion=y" is searched by its first part.
    const tags = categorySlug ? wanted.flatMap((c) => c.osmTags).map((t) => t.split('&')[0]) : MAIN_TAGS;
    const queries = [...new Set(tags)].slice(0, 3).map((t) => `[${t}]`);
    return withBackup(
      () => around(filters, origin, radius, categories),
      async () => {
        // Nominatim does not sort by distance, so look close by first.
        const near = await nominatimAround(queries, origin, Math.min(radius, 5000), categories);
        const found = near.length || radius <= 5000 ? near : await nominatimAround(queries, origin, radius, categories);
        return categorySlug ? found.filter((p) => p.categorySlug === categorySlug) : found;
      },
    );
  },

  async searchByText({ query, origin, radius, categories }) {
    const name = `["name"~"${escapeRegex(query)}",i]`;
    return withBackup(
      () => around(POI_KEYS.map((key) => `${name}["${key}"]`), origin, radius, categories),
      () => nominatimAround([query], origin, radius, categories),
    );
  },

  async getPlaceDetails(externalId, categories) {
    const match = /^(node|way|relation)\/(\d+)$/.exec(externalId);
    if (!match) return null;
    // One known object is quickest from Nominatim; Overpass is the backup here.
    const [element] = await withBackup(
      async () => {
        const id = `${match[1][0].toUpperCase()}${match[2]}`;
        const rows = await nominatim(`/lookup?${DETAIL_PARAMS}&osm_ids=${id}`);
        if (!Array.isArray(rows)) throw new ProviderError('unavailable', 'Unexpected lookup answer');
        return rows.map(fromNominatim);
      },
      () => overpass(`[out:json][timeout:20];${match[1]}(${match[2]});out center tags;`),
    );
    return element ? toPlace(element, categories) : null;
  },

  async geocode(query) {
    const rows = await nominatim(`/search?format=jsonv2&limit=5&accept-language=en&q=${encodeURIComponent(query)}`);
    return rows.map((row) => ({
      label: row.display_name,
      type: row.addresstype ?? row.type,
      coordinates: { latitude: Number(row.lat), longitude: Number(row.lon) },
    }));
  },
};
