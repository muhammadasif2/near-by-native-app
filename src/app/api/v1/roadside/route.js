import { route } from '@/server/api';
import * as schemas from '@/server/schemas';
import { findHelpers } from '@/server/services/roadside';

export const GET = route({ query: schemas.roadside }, ({ query }) => {
  const { lat, lng, radius, need } = query;
  return findHelpers({ origin: { latitude: lat, longitude: lng }, radius, need });
});
