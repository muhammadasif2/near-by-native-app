import { route } from '@/server/api';
import * as schemas from '@/server/schemas';
import { suggest } from '@/server/services/search';

export const GET = route({ query: schemas.suggest }, ({ query }) => suggest(query));
