import { Paginated, route } from '@/server/api';
import { ADMIN_ROLES } from '@/lib/constants';
import * as schemas from '@/server/schemas';
import * as admin from '@/server/services/admin';

export const GET = route({ auth: ADMIN_ROLES, query: schemas.adminList }, async ({ query }) => {
  const { items, total } = await admin.listUsers(query);
  return new Paginated(items, total, query.page, query.pageSize);
});
