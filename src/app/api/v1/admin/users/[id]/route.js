import { route } from '@/server/api';
import { ADMIN_ROLES } from '@/lib/constants';
import * as schemas from '@/server/schemas';
import * as admin from '@/server/services/admin';

export const PATCH = route({ auth: ADMIN_ROLES, body: schemas.adminUserUpdate }, ({ user, params, body }) =>
  admin.updateUser(user, params.id, body),
);
