import { route } from '@/server/api';
import { ADMIN_ROLES } from '@/lib/constants';
import * as schemas from '@/server/schemas';
import * as admin from '@/server/services/admin';

export const PUT = route({ auth: ADMIN_ROLES, body: schemas.adminBusiness }, ({ params, body }) =>
  admin.saveBusiness(body, params.id),
);
export const DELETE = route({ auth: ADMIN_ROLES }, ({ params }) => admin.deleteBusiness(params.id));
