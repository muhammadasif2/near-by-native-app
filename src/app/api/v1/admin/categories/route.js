import { route } from '@/server/api';
import { ADMIN_ROLES } from '@/lib/constants';
import * as schemas from '@/server/schemas';
import * as admin from '@/server/services/admin';

export const GET = route({ auth: ADMIN_ROLES }, () => admin.listCategories());
export const POST = route({ auth: ADMIN_ROLES, body: schemas.adminCategory }, ({ body }) => admin.saveCategory(body));
