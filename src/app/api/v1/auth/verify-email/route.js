import { route } from '@/server/api';
import * as schemas from '@/server/schemas';
import * as auth from '@/server/services/auth';

export const POST = route({ auth: 'user', limit: 'auth', body: schemas.auth.verify }, ({ user, body }) =>
  auth.verifyEmail(user.id, body.code),
);
