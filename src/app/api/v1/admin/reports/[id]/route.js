import { route } from '@/server/api';
import { STAFF_ROLES } from '@/lib/constants';
import * as schemas from '@/server/schemas';
import * as admin from '@/server/services/admin';

export const PATCH = route({ auth: STAFF_ROLES, body: schemas.adminReportUpdate }, ({ params, body }) =>
  admin.resolveReport(params.id, body),
);
