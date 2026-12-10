import { route } from '@/server/api';
import * as schemas from '@/server/schemas';
import { getPlaceDetails } from '@/server/services/places';

export const GET = route({ query: schemas.placeQuery }, ({ query: { ref, lat, lng } }) =>
  getPlaceDetails(ref, lat !== undefined && lng !== undefined ? { latitude: lat, longitude: lng } : null),
);
