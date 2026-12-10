import { SessionResult, route } from '@/server/api';
import * as schemas from '@/server/schemas';
import * as auth from '@/server/services/auth';

export const POST = route({ limit: 'auth', body: schemas.auth.register }, async ({ body }) => {
  const session = await auth.register(body);
  return new SessionResult(session.user, session.tokens);
});
