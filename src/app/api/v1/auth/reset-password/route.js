import { route } from '@/server/api';
import * as schemas from '@/server/schemas';
import * as auth from '@/server/services/auth';

export const POST = route({ limit: 'auth', body: schemas.auth.reset }, ({ body }) => auth.resetPassword(body));
