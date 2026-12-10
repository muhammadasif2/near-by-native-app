import { route } from '@/server/api';
import * as schemas from '@/server/schemas';
import * as favorites from '@/server/services/favorites';

export const GET = route({ auth: 'user', query: schemas.favoriteList }, ({ user, query }) =>
  favorites.listFavorites(user.id, query),
);
export const POST = route({ auth: 'user', body: schemas.favorite }, ({ user, body }) =>
  favorites.addFavorite(user.id, body.ref),
);
export const DELETE = route({ auth: 'user', body: schemas.favorite }, ({ user, body }) =>
  favorites.removeFavorite(user.id, body.ref),
);
