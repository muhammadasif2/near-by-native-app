import { route } from '@/server/api';
import * as schemas from '@/server/schemas';
import { geocode } from '@/server/services/search';

export const GET = route({ query: schemas.geocode }, ({ query }) => geocode(query.q));
