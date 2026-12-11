import { Prisma } from '@prisma/client';
import { db } from '../db.js';

/** Places imported from Overture Maps (open data), kept in our own database. */
export const OPEN_SOURCE = { name: 'overture', attribution: '© Overture Maps Foundation', cacheable: true };

function toPlace(row) {
  const { address, city, country, postalCode } = row;
  return {
    ref: `${OPEN_SOURCE.name}:${row.id}`,
    source: OPEN_SOURCE.name,
    externalId: row.id,
    name: row.name,
    categorySlug: row.categorySlug,
    coordinates: { latitude: row.latitude, longitude: row.longitude },
    address: {
      formatted: [address, city].filter(Boolean).join(', ') || null,
      city,
      state: null,
      country,
      postalCode,
    },
    phone: row.phone,
    website: row.website,
    description: null,
    openNow: null,
    hoursText: [],
    rating: null,
    ratingCount: 0,
    priceLevel: null,
    imageUrl: null,
    featured: false,
  };
}

/** The nearest imported places within the radius, using the PostGIS spatial index. */
export async function findOpenNearby({ origin, radius, categorySlug, text, limit = 500 }) {
  const point = Prisma.sql`ST_SetSRID(ST_MakePoint(${origin.longitude}::float8, ${origin.latitude}::float8), 4326)::geography`;
  const conditions = [Prisma.sql`ST_DWithin(geog, ${point}, ${radius}::float8)`];
  if (categorySlug) conditions.push(Prisma.sql`category_slug = ${categorySlug}`);
  if (text) conditions.push(Prisma.sql`name ILIKE ${`%${text.replace(/[\\%_]/g, '\\$&')}%`}`);
  const rows = await db().$queryRaw`
    SELECT id, name, category_slug AS "categorySlug", latitude, longitude, address, city, country,
           postal_code AS "postalCode", phone, website, ST_Distance(geog, ${point}) AS "distanceMeters"
    FROM open_places
    WHERE ${Prisma.join(conditions, ' AND ')}
    ORDER BY "distanceMeters" ASC, id ASC
    LIMIT ${limit}`;
  return rows.map((row) => ({ ...toPlace(row), distanceMeters: row.distanceMeters }));
}

export async function getOpenPlace(id) {
  const [row] = await db().$queryRaw`
    SELECT id, name, category_slug AS "categorySlug", latitude, longitude, address, city, country,
           postal_code AS "postalCode", phone, website
    FROM open_places
    WHERE id = ${id}`;
  return row ? toPlace(row) : null;
}
