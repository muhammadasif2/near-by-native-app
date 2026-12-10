import { route } from '@/server/api';
import * as schemas from '@/server/schemas';
import * as auth from '@/server/services/auth';
import { rateLimit } from '@/server/api';

export const POST = route({ limit: 'auth', body: schemas.auth.forgot }, async ({ body }) => {
  await rateLimit(`forgot:${body.email}`, 3);
  await auth.forgotPassword(body.email);
});
