import { env } from '../env.js';
import { providerJson, ProviderError } from './fetch.js';

const BASE = 'https://places.googleapis.com/v1';
const MAX_RESULTS = 20; // Google's limit for one request.
const MAX_RADIUS = 50000;
const MAX_PHOTOS = 3;

/**
 * Google place types for each seeded category. A category without an entry
 * (such as tyre shops, which Google has no type for) is searched by text.
 */
export const GOOGLE_TYPES = {
  'petrol-pumps': ['gas_station'],
  restaurants: ['restaurant', 'fast_food_restaurant'],
  hotels: ['hotel', 'motel', 'guest_house', 'hostel'],
  cafes: ['cafe', 'coffee_shop'],
  sweets: ['bakery', 'confectionery', 'dessert_shop', 'candy_store'],
  mechanics: ['car_repair'],
  hospitals: ['hospital'],
  pharmacies: ['pharmacy', 'drugstore'],
  atms: ['atm'],
  banks: ['bank'],
  malls: ['shopping_mall', 'department_store'],
  grocery: ['grocery_store', 'convenience_store'],
  supermarkets: ['supermarket'],
  mosques: ['mosque'],
  parking: ['parking'],
  'car-wash': ['car_wash'],
  'ev-charging': ['electric_vehicle_charging_station'],
  'bus-stations': ['bus_station'],
  'railway-stations': ['train_station'],
  airports: ['airport', 'international_airport'],
  'other-services': ['post_office', 'police', 'fire_station', 'laundry', 'barber_shop'],
};

const PRICE_LEVELS = {
  PRICE_LEVEL_INEXPENSIVE: 1,
  PRICE_LEVEL_MODERATE: 2,
  PRICE_LEVEL_EXPENSIVE: 3,
  PRICE_LEVEL_VERY_EXPENSIVE: 4,
};

const LIST_FIELDS = [
  'id',
  'displayName',
  'formattedAddress',
  'addressComponents',
  'location',
  'types',
  'primaryType',
  'rating',
  'userRatingCount',
  'priceLevel',
  'currentOpeningHours.openNow',
];
const DETAIL_FIELDS = [
  ...LIST_FIELDS,
  'internationalPhoneNumber',
  'websiteUri',
  'regularOpeningHours.weekdayDescriptions',
  'editorialSummary',
  'photos',
];

function call(path, { body, fields } = {}) {
  return providerJson(`${BASE}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: {
      'X-Goog-Api-Key': env().GOOGLE_MAPS_API_KEY,
      ...(fields && { 'X-Goog-FieldMask': fields.join(',') }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
  });
}

const searchFields = LIST_FIELDS.map((field) => `places.${field}`);

const circle = (origin, radius) => ({
  circle: { center: origin, radius: Math.min(radius, MAX_RADIUS) },
});

function categoryFor(place, categories) {
  const types = [place.primaryType, ...(place.types ?? [])];
  for (const type of types) {
    const match = categories.find((c) => GOOGLE_TYPES[c.slug]?.includes(type));
    if (match) return match.slug;
  }
  return null;
}

export function toPlace(place, categories) {
  if (!place?.id || !place.location) return null;
  const part = (type) =>
    place.addressComponents?.find((c) => c.types?.includes(type))?.longText ?? null;
  return {
    ref: `google:${place.id}`,
    source: 'google',
    externalId: place.id,
    name: place.displayName?.text ?? 'Unnamed place',
    categorySlug: categoryFor(place, categories),
    coordinates: { latitude: place.location.latitude, longitude: place.location.longitude },
    address: {
      formatted: place.formattedAddress ?? null,
      city: part('locality'),
      state: part('administrative_area_level_1'),
      country: part('country'),
      postalCode: part('postal_code'),
    },
    phone: place.internationalPhoneNumber ?? null,
    website: place.websiteUri ?? null,
    description: place.editorialSummary?.text ?? null,
    openNow: place.currentOpeningHours?.openNow ?? null,
    hoursText: place.regularOpeningHours?.weekdayDescriptions ?? [],
    rating: place.rating ?? null,
    ratingCount: place.userRatingCount ?? 0,
    priceLevel: PRICE_LEVELS[place.priceLevel] ?? null,
    imageUrl: null,
    photos: [],
  };
}

const toPlaces = (data, categories) =>
  (data.places ?? []).map((p) => toPlace(p, categories)).filter(Boolean);

async function textSearch(textQuery, { origin, radius, fields = searchFields }) {
  return call('/places:searchText', {
    fields,
    body: {
      textQuery,
      pageSize: MAX_RESULTS,
      ...(origin && { locationBias: circle(origin, radius) }),
    },
  });
}

/** Resolves temporary image links; a failed photo never fails the whole page. */
async function photosFor(place) {
  const photos = await Promise.all(
    (place.photos ?? []).slice(0, MAX_PHOTOS).map(async (photo) => {
      try {
        const media = await call(`/${photo.name}/media?maxWidthPx=800&skipHttpRedirect=true`);
        return {
          url: media.photoUri,
          attribution: photo.authorAttributions?.[0]?.displayName ?? null,
        };
      } catch (error) {
        if (error instanceof ProviderError) return null;
        throw error;
      }
    }),
  );
  return photos.filter(Boolean);
}

/** Google Places API (New). */
export const googleProvider = {
  name: 'google',
  attribution: 'Google Maps',
  /** Google's terms allow keeping place ids only, so nothing else is cached or stored. */
  cacheable: false,

  async searchNearby({ origin, radius, categories, categorySlug }) {
    const types = categorySlug
      ? GOOGLE_TYPES[categorySlug]
      : categories.flatMap((c) => GOOGLE_TYPES[c.slug]?.slice(0, 1) ?? []);
    if (!types?.length) {
      const category = categories.find((c) => c.slug === categorySlug);
      if (!category) return [];
      const data = await textSearch(category.keywords[0] ?? category.name, { origin, radius });
      // The category is known from the query even though Google has no type for it.
      return toPlaces(data, categories).map((p) => ({ ...p, categorySlug }));
    }
    const data = await call('/places:searchNearby', {
      fields: searchFields,
      body: {
        includedTypes: types,
        maxResultCount: MAX_RESULTS,
        rankPreference: 'DISTANCE',
        locationRestriction: circle(origin, radius),
      },
    });
    const places = toPlaces(data, categories);
    return categorySlug ? places.map((p) => ({ ...p, categorySlug })) : places;
  },

  async searchByText({ query, origin, radius, categories }) {
    return toPlaces(await textSearch(query, { origin, radius }), categories);
  },

  async getPlaceDetails(externalId, categories) {
    let data;
    try {
      data = await call(`/places/${encodeURIComponent(externalId)}`, { fields: DETAIL_FIELDS });
    } catch (error) {
      if (error.status === 404 || error.status === 400) return null;
      throw error;
    }
    const place = toPlace(data, categories);
    return place && { ...place, photos: await photosFor(data) };
  },

  async geocode(query) {
    const data = await textSearch(query, {
      fields: ['places.formattedAddress', 'places.displayName', 'places.location', 'places.types'],
    });
    return (data.places ?? []).slice(0, 5).map((p) => ({
      label: [p.displayName?.text, p.formattedAddress].filter(Boolean).join(', '),
      type: p.types?.[0] ?? 'place',
      coordinates: { latitude: p.location.latitude, longitude: p.location.longitude },
    }));
  },
};
