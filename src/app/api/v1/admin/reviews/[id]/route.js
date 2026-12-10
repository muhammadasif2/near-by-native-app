import { route } from '@/server/api';
import { STAFF_ROLES } from '@/lib/constants';
import * as schemas from '@/server/schemas';
import * as admin from '@/server/services/admin';

export const PATCH = route({ auth: STAFF_ROLES, body: schemas.adminReviewUpdate }, ({ params, body }) =>
  admin.setReviewHidden(params.id, body.hidden),
);
export const DELETE = route({ auth: STAFF_ROLES }, ({ params }) => admin.removeReview(params.id));
