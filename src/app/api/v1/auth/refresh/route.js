import { SessionResult, route } from '@/server/api';
import * as auth from '@/server/services/auth';
import { REFRESH_COOKIE } from '@/server/session';

export const POST = route({ limit: 'auth' }, async ({ request }) => {
  const session = await auth.refresh(request.cookies.get(REFRESH_COOKIE)?.value);
  return new SessionResult(session.user, session.tokens);
});
