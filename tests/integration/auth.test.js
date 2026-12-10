import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { GET as adminStats } from '@/app/api/v1/admin/stats/route';
import { PATCH as adminUser } from '@/app/api/v1/admin/users/[id]/route';
import { POST as login } from '@/app/api/v1/auth/login/route';
import { POST as logout } from '@/app/api/v1/auth/logout/route';
import { POST as refresh } from '@/app/api/v1/auth/refresh/route';
import { POST as register } from '@/app/api/v1/auth/register/route';
import { DELETE as unfavorite, GET as favorites, POST as favorite } from '@/app/api/v1/favorites/route';
import { POST as report } from '@/app/api/v1/reviews/[id]/report/route';
import { DELETE as deleteReview, PATCH as editReview } from '@/app/api/v1/reviews/[id]/route';
import { GET as reviews, POST as review } from '@/app/api/v1/reviews/route';
import { GET as me } from '@/app/api/v1/users/me/route';
import { db } from '@/server/db';
import { client } from './helpers';

const password = 'correct-horse-battery';
const post = (body) => ({ method: 'POST', body });

async function account(email) {
  const http = client();
  const result = await http.call(register, '/api/v1/auth/register', post({ email, password, displayName: 'Tester' }));
  return { http, user: result.data };
}

beforeAll(async () => {
  await db().user.deleteMany();
});
afterEach(() => vi.restoreAllMocks());
afterAll(() => db().$disconnect());

describe('authentication', () => {
  it('registers, stores a hash, and signs in with httpOnly cookies', async () => {
    const { http, user } = await account('a@example.com');
    expect(user).toMatchObject({ email: 'a@example.com', role: 'USER', emailVerified: false });
    expect(user.passwordHash).toBeUndefined();
    const stored = await db().user.findUnique({ where: { email: 'a@example.com' } });
    expect(stored.passwordHash).toMatch(/^argon2id\$/);
    expect([...http.jar.keys()].sort()).toEqual(['nn_access', 'nn_refresh']);
    expect((await http.call(me, '/api/v1/users/me')).data.id).toBe(user.id);
  });

  it('rejects duplicates, weak passwords and wrong credentials', async () => {
    const http = client();
    const path = '/api/v1/auth/register';
    expect((await http.call(register, path, post({ email: 'A@example.com', password, displayName: 'Again' }))).status).toBe(409);
    expect((await http.call(register, path, post({ email: 'b@example.com', password: 'short', displayName: 'B x' }))).status).toBe(400);
    expect((await http.call(login, '/api/v1/auth/login', post({ email: 'a@example.com', password: 'wrong-password' }))).status).toBe(401);
    expect((await http.call(login, '/api/v1/auth/login', post({ email: 'nobody@example.com', password }))).status).toBe(401);
  });

  it('rotates refresh tokens and revokes the family when one is reused', async () => {
    const { http } = await account('rotate@example.com');
    const stolen = http.jar.get('nn_refresh');
    expect((await http.call(refresh, '/api/v1/auth/refresh', { method: 'POST' })).status).toBe(200);
    const current = http.jar.get('nn_refresh');
    expect(current).not.toBe(stolen);

    const thief = client();
    thief.jar.set('nn_refresh', stolen);
    expect((await thief.call(refresh, '/api/v1/auth/refresh', { method: 'POST' })).status).toBe(401);
    expect((await http.call(refresh, '/api/v1/auth/refresh', { method: 'POST' })).status).toBe(401);
  });

  it('signs out and protects personal routes', async () => {
    const { http } = await account('out@example.com');
    const token = http.jar.get('nn_refresh');
    await http.call(logout, '/api/v1/auth/logout', { method: 'POST' });
    expect((await http.call(favorites, '/api/v1/favorites')).status).toBe(401);
    http.jar.set('nn_refresh', token);
    expect((await http.call(refresh, '/api/v1/auth/refresh', { method: 'POST' })).status).toBe(401);
  });

  it('refuses cross-origin requests that carry cookies', async () => {
    const { http } = await account('csrf@example.com');
    const result = await http.call(logout, '/api/v1/auth/logout', {
      method: 'POST',
      headers: { origin: 'https://evil.example' },
    });
    expect(result.status).toBe(403);
  });
});

describe('roles', () => {
  it('keeps ordinary users and moderators out of what they may not do', async () => {
    const { http, user } = await account('mod@example.com');
    const target = (await account('target@example.com')).user;
    expect((await http.call(adminStats, '/api/v1/admin/stats')).status).toBe(403);
    expect((await client().call(adminStats, '/api/v1/admin/stats')).status).toBe(401);

    await db().user.update({ where: { id: user.id }, data: { role: 'MODERATOR' } });
    expect((await http.call(adminStats, '/api/v1/admin/stats')).status).toBe(200);
    const patch = { method: 'PATCH', body: { role: 'SUPER_ADMIN' }, params: { id: target.id } };
    expect((await http.call(adminUser, '/api/v1/admin/users/x', patch)).status).toBe(403);

    await db().user.update({ where: { id: user.id }, data: { role: 'ADMIN' } });
    expect((await http.call(adminUser, '/api/v1/admin/users/x', patch)).status).toBe(403);
  });
});

describe('favorites and reviews', () => {
  const ref = 'osm:node/99';
  const provider = () =>
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
      Response.json({ elements: [{ type: 'node', id: 99, lat: 31.52, lon: 74.35, tags: { name: 'Cafe X', amenity: 'cafe' } }] }),
    );

  it('links an external place to one application record', async () => {
    provider();
    const { http } = await account('fav@example.com');
    await http.call(favorite, '/api/v1/favorites', post({ ref }));
    await http.call(favorite, '/api/v1/favorites', post({ ref }));
    const list = await http.call(favorites, '/api/v1/favorites');
    expect(list.data).toHaveLength(1);
    expect(list.data[0].place).toMatchObject({ ref, name: 'Cafe X', source: 'osm' });
    expect(await db().externalPlaceReference.count()).toBe(1);

    await http.call(unfavorite, '/api/v1/favorites', { method: 'DELETE', body: { ref } });
    expect((await http.call(favorites, '/api/v1/favorites')).data).toEqual([]);
  });

  it('allows one review per user, and only its author may change it', async () => {
    provider();
    const author = await account('author@example.com');
    const other = await account('other@example.com');
    const created = await author.http.call(review, '/api/v1/reviews', post({ ref, rating: 4, comment: 'Good' }));
    expect(created.status).toBe(200);
    expect((await author.http.call(review, '/api/v1/reviews', post({ ref, rating: 5 }))).status).toBe(409);
    expect((await author.http.call(review, '/api/v1/reviews', post({ ref, rating: 9 }))).status).toBe(400);

    const params = { id: created.data.id };
    const edit = { method: 'PATCH', body: { rating: 2 }, params };
    expect((await other.http.call(editReview, '/api/v1/reviews/x', edit)).status).toBe(403);
    expect((await author.http.call(editReview, '/api/v1/reviews/x', edit)).data.rating).toBe(2);

    const flag = { method: 'POST', body: { reason: 'SPAM' }, params };
    expect((await other.http.call(report, '/api/v1/reviews/x/report', flag)).status).toBe(200);
    expect((await other.http.call(report, '/api/v1/reviews/x/report', flag)).status).toBe(409);

    await other.http.call(review, '/api/v1/reviews', post({ ref, rating: 4 }));
    const business = await db().business.findFirst({ where: { name: 'Cafe X' } });
    expect(business).toMatchObject({ ratingAverage: 3, ratingCount: 2 });

    await author.http.call(deleteReview, '/api/v1/reviews/x', { method: 'DELETE', params });
    const list = await client().call(reviews, `/api/v1/reviews?ref=${encodeURIComponent(ref)}`);
    expect(list.data.items).toHaveLength(1);
  });
});
