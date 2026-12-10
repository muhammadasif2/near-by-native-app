import { route } from '@/server/api';
import * as schemas from '@/server/schemas';
import * as reviews from '@/server/services/reviews';

export const PATCH = route({ auth: 'user', body: schemas.reviewUpdate }, ({ user, params, body }) =>
  reviews.updateReview(user.id, params.id, body),
);
export const DELETE = route({ auth: 'user' }, ({ user, params }) => reviews.deleteReview(user.id, params.id));
