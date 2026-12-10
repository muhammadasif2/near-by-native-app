import { route } from '@/server/api';
import { ADMIN_ROLES } from '@/lib/constants';
import * as schemas from '@/server/schemas';
import * as admin from '@/server/services/admin';

export const GET = route({ auth: ADMIN_ROLES }, () => admin.listConfig());
export const PUT = route({ auth: ['SUPER_ADMIN'], body: schemas.adminConfig }, ({ body }) => admin.setConfig(body));
