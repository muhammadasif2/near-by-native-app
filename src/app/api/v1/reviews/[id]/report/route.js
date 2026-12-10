import { route } from '@/server/api';
import * as schemas from '@/server/schemas';
import * as reviews from '@/server/services/reviews';

export const POST = route({ auth: 'user', body: schemas.reviewReport }, ({ user, params, body }) =>
  reviews.reportReview(user.id, params.id, body),
);
