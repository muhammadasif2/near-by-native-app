import { db } from '../db.js';
import { badRequest, conflict, forbidden, notFound } from '../errors.js';
import { ensureBusiness, findBusinessId } from './places.js';

const include = { user: { include: { profile: true } } };

const toReview = (review) => ({
  id: review.id,
  businessId: review.businessId,
  authorId: review.userId,
  authorName: review.user.profile?.displayName ?? 'NearbyNow user',
  rating: review.rating,
  comment: review.comment,
  createdAt: review.createdAt,
  updatedAt: review.updatedAt,
});

export async function refreshRating(businessId) {
  const stats = await db().review.aggregate({
    where: { businessId, hidden: false },
    _avg: { rating: true },
    _count: true,
  });
  await db().business.update({
    where: { id: businessId },
    data: { ratingAverage: stats._avg.rating, ratingCount: stats._count },
  });
}

export async function listReviews({ ref, page, pageSize }, userId) {
  const businessId = await findBusinessId(ref);
  if (!businessId) return { items: [], mine: null, meta: { page, pageSize, total: 0, hasMore: false } };
  const where = { businessId, hidden: false };
  const [rows, total, mine] = await Promise.all([
    db().review.findMany({ where, include, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
    db().review.count({ where }),
    userId ? db().review.findUnique({ where: { userId_businessId: { userId, businessId } }, include }) : null,
  ]);
  return {
    items: rows.map(toReview),
    mine: mine ? toReview(mine) : null,
    meta: { page, pageSize, total, hasMore: page * pageSize < total },
  };
}

export async function createReview(userId, { ref, rating, comment }) {
  const businessId = await ensureBusiness(ref);
  let review;
  try {
    review = await db().review.create({ data: { userId, businessId, rating, comment: comment || null }, include });
  } catch (error) {
    if (error.code === 'P2002') throw conflict('You have already reviewed this place. Edit your review instead.');
    throw error;
  }
  await refreshRating(businessId);
  return toReview(review);
}

async function ownReview(userId, id) {
  const review = await db().review.findUnique({ where: { id } });
  if (!review) throw notFound('That review no longer exists.');
  if (review.userId !== userId) throw forbidden('You can only change your own reviews.');
  return review;
}

export async function updateReview(userId, id, { rating, comment }) {
  const existing = await ownReview(userId, id);
  const review = await db().review.update({ where: { id }, data: { rating, comment: comment || null }, include });
  await refreshRating(existing.businessId);
  return toReview(review);
}

export async function deleteReview(userId, id) {
  const existing = await ownReview(userId, id);
  await db().review.delete({ where: { id } });
  await refreshRating(existing.businessId);
}

export async function reportReview(userId, reviewId, { reason, note }) {
  const review = await db().review.findUnique({ where: { id: reviewId } });
  if (!review) throw notFound('That review no longer exists.');
  if (review.userId === userId) throw badRequest('You cannot report your own review.');
  try {
    await db().reviewReport.create({ data: { reviewId, reporterId: userId, reason, note: note || null } });
  } catch (error) {
    if (error.code === 'P2002') throw conflict('You have already reported this review.');
    throw error;
  }
}
