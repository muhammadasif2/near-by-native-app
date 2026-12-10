import { Prisma } from '@prisma/client';
import { isOpenNow } from '../../lib/hours.js';
import { db } from '../db.js';

const MAX_HELPERS = 30;

/**
 * Application listings that can help right now: switched to available and not outside
 * their opening hours. Provider places are left out because nobody confirms them.
 */
export async function findHelpers({ origin, radius, need }) {
  const point = Prisma.sql`ST_SetSRID(ST_MakePoint(${origin.longitude}::float8, ${origin.latitude}::float8), 4326)::geography`;
  const conditions = [
    Prisma.sql`b.owned_by_app AND b.active AND b.deleted_at IS NULL`,
    Prisma.sql`b.roadside_available AND cardinality(b.roadside_services) > 0`,
    Prisma.sql`ST_DWithin(l.geog, ${point}, ${radius}::float8)`,
  ];
  if (need) conditions.push(Prisma.sql`${need} = ANY(b.roadside_services)`);
  const rows = await db().$queryRaw`
    SELECT b.id::text AS id, ST_Distance(l.geog, ${point}) AS distance
    FROM businesses b
    JOIN business_locations l ON l.business_id = b.id
    WHERE ${Prisma.join(conditions, ' AND ')}
    ORDER BY distance ASC, b.id ASC
    LIMIT 200`;
  const businesses = await db().business.findMany({
    where: { id: { in: rows.map((row) => row.id) } },
    include: { location: true, hours: true },
  });
  const byId = new Map(businesses.map((b) => [b.id, b]));
  return rows
    .flatMap(({ id, distance }) => {
      const b = byId.get(id);
      const openNow = isOpenNow(b.hours, b.timezone);
      if (openNow === false) return [];
      return [
        {
          ref: `local:${b.id}`,
          name: b.name,
          address: [b.location.address, b.location.city].filter(Boolean).join(', ') || null,
          coordinates: { latitude: b.location.latitude, longitude: b.location.longitude },
          distanceMeters: distance,
          services: b.roadsideServices,
          comesToYou: b.comesToYou,
          verified: b.roadsideVerified,
          rate: b.roadsideRate,
          phone: b.phone,
          whatsapp: b.whatsapp,
        },
      ];
    })
    .slice(0, MAX_HELPERS);
}
