import { route } from '@/server/api';
import * as schemas from '@/server/schemas';
import { registerShop } from '@/server/services/shops';

export const POST = route({ body: schemas.shopRegistration, limit: 'auth' }, ({ body }) => registerShop(body));
