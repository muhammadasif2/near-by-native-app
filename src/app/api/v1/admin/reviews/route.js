import { Paginated, route } from '@/server/api';
import { STAFF_ROLES } from '@/lib/constants';
import * as schemas from '@/server/schemas';
import * as admin from '@/server/services/admin';

export const GET = route({ auth: STAFF_ROLES, query: schemas.adminList }, async ({ query }) => {
  const { items, total } = await admin.listReviews(query);
  return new Paginated(items, total, query.page, query.pageSize);
});
