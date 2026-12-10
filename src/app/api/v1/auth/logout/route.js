import { SessionResult, route } from '@/server/api';
import * as auth from '@/server/services/auth';
import { REFRESH_COOKIE } from '@/server/session';

export const POST = route({}, async ({ request }) => {
  await auth.logout(request.cookies.get(REFRESH_COOKIE)?.value);
  return new SessionResult(null, null);
});
