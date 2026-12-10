import { route } from '@/server/api';
import * as schemas from '@/server/schemas';
import * as shops from '@/server/services/shops';

const keyOf = (request) => request.headers.get('x-shop-key');

export const GET = route({}, ({ request }) => shops.getShop(keyOf(request)));
export const PATCH = route({ body: schemas.shopAvailability }, ({ request, body }) =>
  shops.setAvailability(keyOf(request), body.available),
);
export const DELETE = route({}, ({ request }) => shops.removeShop(keyOf(request)));
