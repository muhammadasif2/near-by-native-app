import { route } from '@/server/api';
import * as schemas from '@/server/schemas';
import { getRoute } from '@/server/providers/directions';

export const GET = route({ query: schemas.directions }, ({ query }) =>
  getRoute(
    { latitude: query.fromLat, longitude: query.fromLng },
    { latitude: query.toLat, longitude: query.toLng },
    query.mode,
  ),
);
