import { route } from '@/server/api';
import { db } from '@/server/db';
import { env } from '@/server/env';

const PUBLIC_KEYS = ['support_email', 'announcement'];

export const GET = route({}, async () => {
  const rows = await db().appConfig.findMany({ where: { key: { in: PUBLIC_KEYS } } });
  return {
    ...Object.fromEntries(rows.map((row) => [row.key, row.value])),
    // OpenStreetMap has no ratings, prices or live opening status to filter by.
    richFilters: env().PLACES_PROVIDER !== 'osm',
    // The mobile app picks its map from this: Google results belong on a Google map.
    placesProvider: env().PLACES_PROVIDER,
  };
});
