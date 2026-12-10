import { route } from '@/server/api';
import * as schemas from '@/server/schemas';
import { search } from '@/server/services/search';

export const GET = route({ query: schemas.search }, ({ query, user }) => search(query, user?.id));
