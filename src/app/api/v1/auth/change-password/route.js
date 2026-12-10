import { SessionResult, route } from '@/server/api';
import * as schemas from '@/server/schemas';
import * as auth from '@/server/services/auth';

export const POST = route(
  { auth: 'user', limit: 'auth', body: schemas.auth.changePassword },
  async ({ user, body }) => {
    const session = await auth.changePassword(user.id, body);
    return new SessionResult(session.user, session.tokens);
  },
);
