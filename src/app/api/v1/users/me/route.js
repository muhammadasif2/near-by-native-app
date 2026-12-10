import { SessionResult, route } from '@/server/api';
import * as schemas from '@/server/schemas';
import * as users from '@/server/services/users';

export const GET = route({ auth: 'user' }, ({ user }) => users.getProfile(user.id));

export const PATCH = route({ auth: 'user', body: schemas.profile }, ({ user, body }) =>
  users.updateProfile(user.id, body),
);

export const DELETE = route(
  { auth: 'user', limit: 'auth', body: schemas.deleteAccount },
  async ({ user, body }) => {
    await users.deleteAccount(user.id, body.password);
    return new SessionResult(null, null);
  },
);
