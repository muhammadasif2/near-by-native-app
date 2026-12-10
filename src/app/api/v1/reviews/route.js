import { route } from '@/server/api';
import * as schemas from '@/server/schemas';
import * as reviews from '@/server/services/reviews';

export const GET = route({ query: schemas.reviewList }, ({ query, user }) => reviews.listReviews(query, user?.id));
export const POST = route({ auth: 'user', body: schemas.reviewCreate }, ({ user, body }) =>
  reviews.createReview(user.id, body),
);
