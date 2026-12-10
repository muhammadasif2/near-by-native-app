import { createHash } from 'node:crypto';
import { db } from '../db.js';
import { env } from '../env.js';
import { badRequest, forbidden, HttpError, notFound } from '../errors.js';
import { invalidateCategories } from './categories.js';
import { refreshRating } from './reviews.js';

const contains = (q) => ({ contains: q, mode: 'insensitive' });
const paging = ({ page, pageSize }) => ({ skip: (page - 1) * pageSize, take: pageSize });

export async function dashboardStats() {
  const since = new Date(Date.now() - 6 * 86_400_000);
  since.setUTCHours(0, 0, 0, 0);
  const [users, businesses, categories, reviews, openReports, byDay] = await Promise.all([
    db().user.count({ where: { deletedAt: null } }),
    db().business.count({ where: { ownedByApp: true, deletedAt: null } }),
    db().category.count({ where: { active: true } }),
    db().review.count(),
    db().reviewReport.count({ where: { status: 'OPEN' } }),
    db().$queryRaw`
      SELECT to_char(created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') AS day, count(*)::int AS count
      FROM search_history WHERE created_at >= ${since} GROUP BY 1 ORDER BY 1`,
  ]);
  const counts = new Map(byDay.map((row) => [row.day, row.count]));
  const searchesByDay = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(since.getTime() + index * 86_400_000).toISOString().slice(0, 10);
    return { day, count: counts.get(day) ?? 0 };
  });
  return {
    users,
    businesses,
    categories,
    reviews,
    openReports,
    searchesByDay,
    searchesLast7Days: searchesByDay.reduce((sum, row) => sum + row.count, 0),
  };
}

export async function listUsers(query) {
  const where = {
    deletedAt: null,
    ...(query.q && { OR: [{ email: contains(query.q) }, { profile: { displayName: contains(query.q) } }] }),
  };
  const [rows, total] = await Promise.all([
    db().user.findMany({ where, include: { profile: true }, orderBy: { createdAt: 'desc' }, ...paging(query) }),
    db().user.count({ where }),
  ]);
  const items = rows.map((u) => ({
    id: u.id,
    email: u.email,
    displayName: u.profile?.displayName ?? '',
    role: u.role,
    emailVerified: u.emailVerifiedAt !== null,
    active: u.active,
    createdAt: u.createdAt,
  }));
  return { items, total };
}

/** Only a super admin may change roles or act on staff accounts. */
export async function updateUser(actor, id, { role, active }) {
  if (actor.id === id) throw badRequest('You cannot change your own role or status.');
  const target = await db().user.findFirst({ where: { id, deletedAt: null } });
  if (!target) throw notFound('User not found.');
  if (actor.role !== 'SUPER_ADMIN' && (role !== undefined || target.role !== 'USER')) {
    throw forbidden('Only a super admin can change roles or staff accounts.');
  }
  await db().user.update({ where: { id }, data: { role, active } });
  if (active === false) {
    await db().refreshToken.updateMany({ where: { userId: id, revokedAt: null }, data: { revokedAt: new Date() } });
  }
}

export const listCategories = () => db().category.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] });

export async function saveCategory(data, id) {
  const category = id
    ? await db().category.update({ where: { id }, data })
    : await db().category.create({ data });
  invalidateCategories();
  return category;
}

export async function deleteCategory(id) {
  if (await db().business.count({ where: { categoryId: id } })) {
    throw badRequest('This category is in use. Deactivate it instead.');
  }
  await db().category.delete({ where: { id } });
  invalidateCategories();
}

const businessInclude = {
  location: true,
  category: true,
  hours: { orderBy: [{ dayOfWeek: 'asc' }, { opensAt: 'asc' }] },
  images: { orderBy: { sortOrder: 'asc' } },
};

const toAdminBusiness = (b) => ({
  id: b.id,
  name: b.name,
  description: b.description,
  categoryId: b.categoryId,
  categoryName: b.category?.name ?? '',
  phone: b.phone,
  website: b.website,
  priceLevel: b.priceLevel,
  timezone: b.timezone,
  featured: b.featured,
  active: b.active,
  roadsideServices: b.roadsideServices,
  roadsideAvailable: b.roadsideAvailable,
  roadsideVerified: b.roadsideVerified,
  comesToYou: b.comesToYou,
  whatsapp: b.whatsapp,
  roadsideRate: b.roadsideRate,
  latitude: b.location?.latitude,
  longitude: b.location?.longitude,
  address: b.location?.address ?? '',
  city: b.location?.city ?? '',
  state: b.location?.state ?? null,
  country: b.location?.country ?? '',
  postalCode: b.location?.postalCode ?? null,
  hours: b.hours.map(({ dayOfWeek, opensAt, closesAt }) => ({ dayOfWeek, opensAt, closesAt })),
  images: b.images.map((image) => image.url),
  ratingAverage: b.ratingAverage,
  ratingCount: b.ratingCount,
  createdAt: b.createdAt,
});

export async function listBusinesses(query) {
  const where = {
    ownedByApp: true,
    deletedAt: null,
    ...(query.q && { OR: [{ name: contains(query.q) }, { location: { city: contains(query.q) } }] }),
  };
  const [rows, total] = await Promise.all([
    db().business.findMany({ where, include: businessInclude, orderBy: { createdAt: 'desc' }, ...paging(query) }),
    db().business.count({ where }),
  ]);
  return { items: rows.map(toAdminBusiness), total };
}

export async function saveBusiness(input, id) {
  const { latitude, longitude, address, city, state, country, postalCode, hours, images, ...fields } = input;
  const location = { latitude, longitude, address, city, state: state || null, country, postalCode: postalCode || null };
  const data = { ...fields, website: fields.website || null, whatsapp: fields.whatsapp || null };
  const hourRows = hours.map((h) => ({ ...h }));
  const imageRows = images.map((url, sortOrder) => ({ url, sortOrder }));

  if (id) {
    const existing = await db().business.findFirst({ where: { id, ownedByApp: true, deletedAt: null } });
    if (!existing) throw notFound('Business not found.');
  }
  const business = id
    ? await db().business.update({
        where: { id },
        data: {
          ...data,
          location: { upsert: { create: location, update: location } },
          hours: { deleteMany: {}, create: hourRows },
          images: { deleteMany: {}, create: imageRows },
        },
        include: businessInclude,
      })
    : await db().business.create({
        data: { ...data, location: { create: location }, hours: { create: hourRows }, images: { create: imageRows } },
        include: businessInclude,
      });
  return toAdminBusiness(business);
}

export async function deleteBusiness(id) {
  await db().business.update({ where: { id }, data: { deletedAt: new Date(), active: false } });
}

export async function listReviews(query) {
  const where = query.q
    ? { OR: [{ comment: contains(query.q) }, { business: { name: contains(query.q) } }] }
    : {};
  const [rows, total] = await Promise.all([
    db().review.findMany({
      where,
      include: { business: true, user: true, _count: { select: { reports: true } } },
      orderBy: { createdAt: 'desc' },
      ...paging(query),
    }),
    db().review.count({ where }),
  ]);
  const items = rows.map((r) => ({
    id: r.id,
    businessName: r.business.name || 'External place',
    authorEmail: r.user.email,
    rating: r.rating,
    comment: r.comment,
    hidden: r.hidden,
    reportCount: r._count.reports,
    createdAt: r.createdAt,
  }));
  return { items, total };
}

export async function setReviewHidden(id, hidden) {
  const review = await db().review.update({ where: { id }, data: { hidden } });
  await refreshRating(review.businessId);
}

export async function removeReview(id) {
  const review = await db().review.delete({ where: { id } });
  await refreshRating(review.businessId);
}

export async function listReports(query) {
  const where = { status: query.status };
  const [rows, total] = await Promise.all([
    db().reviewReport.findMany({
      where,
      include: { reporter: true, review: { include: { business: true } } },
      orderBy: { createdAt: 'asc' },
      ...paging(query),
    }),
    db().reviewReport.count({ where }),
  ]);
  const items = rows.map((r) => ({
    id: r.id,
    reviewId: r.reviewId,
    reason: r.reason,
    note: r.note,
    status: r.status,
    reviewComment: r.review.comment,
    reviewRating: r.review.rating,
    businessName: r.review.business.name || 'External place',
    reporterEmail: r.reporter.email,
    createdAt: r.createdAt,
  }));
  return { items, total };
}

export async function resolveReport(id, { status, hideReview }) {
  const report = await db().reviewReport.update({ where: { id }, data: { status, resolvedAt: new Date() } });
  if (hideReview) await setReviewHidden(report.reviewId, true);
}

export async function searchAnalytics() {
  const top = (field, extra = {}) =>
    db().searchHistory.groupBy({
      by: [field],
      where: { [field]: { not: null }, ...extra },
      _count: { [field]: true },
      orderBy: { _count: { [field]: 'desc' } },
      take: 10,
    });
  const [queries, categories, empty] = await Promise.all([
    top('query'),
    top('categorySlug'),
    top('query', { resultCount: 0 }),
  ]);
  const rows = (list, field) => list.map((r) => ({ [field]: r[field], count: r._count[field] }));
  return {
    topQueries: rows(queries, 'query'),
    topCategories: rows(categories, 'categorySlug'),
    zeroResultQueries: rows(empty, 'query'),
  };
}

export const listConfig = () => db().appConfig.findMany({ orderBy: { key: 'asc' } });

export async function setConfig({ key, value }) {
  await db().appConfig.update({ where: { key }, data: { value } });
}

export async function broadcast({ title, body }) {
  const users = await db().user.findMany({ where: { active: true, deletedAt: null }, select: { id: true } });
  await db().notification.createMany({ data: users.map((u) => ({ userId: u.id, title, body })) });
  return { sent: users.length };
}

/** Signature for a direct browser upload; the API secret never leaves the server. */
export function uploadSignature() {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = env();
  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    throw new HttpError(503, 'Image uploads are not configured. Paste an image URL instead.');
  }
  const timestamp = Math.floor(Date.now() / 1000);
  const folder = 'nearbynow';
  const signature = createHash('sha1')
    .update(`folder=${folder}&timestamp=${timestamp}${CLOUDINARY_API_SECRET}`)
    .digest('hex');
  return { cloudName: CLOUDINARY_CLOUD_NAME, apiKey: CLOUDINARY_API_KEY, timestamp, folder, signature };
}
