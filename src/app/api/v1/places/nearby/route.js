import { route } from '@/server/api';
import * as schemas from '@/server/schemas';
import { searchPlaces } from '@/server/services/places';

export const GET = route({ query: schemas.nearby }, ({ query }) => {
  const { lat, lng, category, ...filters } = query;
  return searchPlaces({ ...filters, origin: { latitude: lat, longitude: lng }, categorySlug: category });
});
