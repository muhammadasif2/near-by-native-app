import { distanceMeters } from '../../lib/geo.js';
import { db } from '../db.js';
import { HttpError } from '../errors.js';
import { businessSummary, ensureBusiness, externalDetails, findBusinessId } from './places.js';

export async function listFavorites(userId, { lat, lng }) {
  const origin = lat !== undefined && lng !== undefined ? { latitude: lat, longitude: lng } : null;
  const rows = await db().favorite.findMany({
    where: { userId, business: { active: true, deletedAt: null } },
    orderBy: { createdAt: 'desc' },
    include: {
      business: {
        include: { location: true, category: true, hours: true, images: true, references: true },
      },
    },
  });
  const favorites = await Promise.all(
    rows.map(async (row) => {
      const place = await placeFor(row.business);
      if (!place) return null;
      return {
        id: row.id,
        createdAt: row.createdAt,
        place: {
          ...place,
          distanceMeters: origin ? distanceMeters(origin, place.coordinates) : null,
        },
      };
    }),
  );
  return favorites.filter(Boolean);
}

/** Uses stored data, or asks the provider when only its place id may be kept. */
async function placeFor(business) {
  if (business.location) return businessSummary(business);
  const [reference] = business.references;
  if (!reference) return null;
  const ref = `${reference.provider}:${reference.externalId}`;
  try {
    const { place } = await externalDetails(ref);
    return {
      ref,
      source: reference.provider,
      name: place.name,
      categorySlug: place.categorySlug,
      coordinates: place.coordinates,
      address: place.address,
      openNow: place.openNow,
      rating: business.ratingAverage ?? place.rating,
      ratingCount: business.ratingAverage ? business.ratingCount : place.ratingCount,
      priceLevel: place.priceLevel,
      imageUrl: null,
      featured: business.featured,
    };
  } catch (error) {
    // One unavailable place must not hide the rest of the list.
    if (error instanceof HttpError) return null;
    throw error;
  }
}

export async function addFavorite(userId, ref) {
  const businessId = await ensureBusiness(ref);
  await db().favorite.upsert({
    where: { userId_businessId: { userId, businessId } },
    create: { userId, businessId },
    update: {},
  });
}

export async function removeFavorite(userId, ref) {
  const businessId = await findBusinessId(ref);
  if (businessId) await db().favorite.deleteMany({ where: { userId, businessId } });
}
