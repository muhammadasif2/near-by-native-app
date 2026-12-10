import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as analytics } from '@/app/api/v1/admin/analytics/route';
import { DELETE as removeBusiness, PUT as updateBusiness } from '@/app/api/v1/admin/businesses/[id]/route';
import { GET as businesses, POST as createBusiness } from '@/app/api/v1/admin/businesses/route';
import { DELETE as removeCategory } from '@/app/api/v1/admin/categories/[id]/route';
import { GET as config, PUT as setConfig } from '@/app/api/v1/admin/config/route';
import { POST as broadcast } from '@/app/api/v1/admin/notifications/route';
import { PATCH as resolveReport } from '@/app/api/v1/admin/reports/[id]/route';
import { GET as reports } from '@/app/api/v1/admin/reports/route';
import { GET as stats } from '@/app/api/v1/admin/stats/route';
import { GET as users } from '@/app/api/v1/admin/users/route';
import { POST as register } from '@/app/api/v1/auth/register/route';
import { GET as notifications } from '@/app/api/v1/notifications/route';
import { db } from '@/server/db';
import { client } from './helpers';

const admin = client();

beforeAll(async () => {
  await db().user.deleteMany();
  await db().business.deleteMany();
  const result = await admin.call(register, '/api/v1/auth/register', {
    method: 'POST',
    body: { email: 'boss@example.com', password: 'correct-horse-battery', displayName: 'Boss' },
  });
  await db().user.update({ where: { id: result.data.id }, data: { role: 'SUPER_ADMIN' } });
});
afterAll(() => db().$disconnect());

describe('admin dashboard APIs', () => {
  it('creates, edits, protects and soft-deletes a business', async () => {
    const category = await db().category.findUniqueOrThrow({ where: { slug: 'cafes' } });
    const body = {
      name: 'Admin Cafe',
      categoryId: category.id,
      latitude: 31.5,
      longitude: 74.3,
      city: 'Lahore',
      timezone: 'Asia/Karachi',
      hours: [{ dayOfWeek: 1, opensAt: 540, closesAt: 1020 }],
      images: ['https://example.com/a.jpg'],
    };
    const created = await admin.call(createBusiness, '/api/v1/admin/businesses', { method: 'POST', body });
    expect(created.data).toMatchObject({ name: 'Admin Cafe', categoryName: 'Cafes', city: 'Lahore' });

    const params = { id: created.data.id };
    const updated = await admin.call(updateBusiness, '/api/v1/admin/businesses/x', {
      method: 'PUT',
      body: { ...created.data, featured: true, latitude: 31.6 },
      params,
    });
    expect(updated.data).toMatchObject({ featured: true, latitude: 31.6, images: body.images });

    const [row] = await db().$queryRaw`SELECT ST_Y(geog::geometry) AS lat FROM business_locations`;
    expect(row.lat).toBeCloseTo(31.6);

    const inUse = await admin.call(removeCategory, '/api/v1/admin/categories/x', {
      method: 'DELETE',
      params: { id: category.id },
    });
    expect(inUse.status).toBe(400);

    await admin.call(removeBusiness, '/api/v1/admin/businesses/x', { method: 'DELETE', params });
    expect((await admin.call(businesses, '/api/v1/admin/businesses')).data).toEqual([]);
    expect(await db().business.count()).toBe(1);
  });

  it('validates business input', async () => {
    const result = await admin.call(createBusiness, '/api/v1/admin/businesses', {
      method: 'POST',
      body: { name: 'Bad', latitude: 200, longitude: 0, timezone: 'Nowhere/City' },
    });
    expect(result.status).toBe(400);
    expect(result.error.details.join(' ')).toMatch(/categoryId.*latitude|latitude/);
  });

  it('serves the dashboard, lists, analytics and configuration', async () => {
    expect((await admin.call(stats, '/api/v1/admin/stats')).data.searchesByDay).toHaveLength(7);
    expect((await admin.call(users, '/api/v1/admin/users?q=boss')).meta.total).toBe(1);
    expect((await admin.call(analytics, '/api/v1/admin/analytics')).data).toHaveProperty('topQueries');
    expect((await admin.call(reports, '/api/v1/admin/reports')).data).toEqual([]);
    const missing = await admin.call(resolveReport, '/api/v1/admin/reports/x', {
      method: 'PATCH',
      body: { status: 'DISMISSED' },
      params: { id: '00000000-0000-0000-0000-000000000000' },
    });
    expect(missing.status).toBe(404);

    await admin.call(setConfig, '/api/v1/admin/config', { method: 'PUT', body: { key: 'announcement', value: 'Hi' } });
    const entries = (await admin.call(config, '/api/v1/admin/config')).data;
    expect(entries.find((e) => e.key === 'announcement').value).toBe('Hi');
  });

  it('broadcasts an in-app notification', async () => {
    const sent = await admin.call(broadcast, '/api/v1/admin/notifications', {
      method: 'POST',
      body: { title: 'Hello', body: 'Welcome aboard' },
    });
    expect(sent.data.sent).toBe(1);
    expect((await admin.call(notifications, '/api/v1/notifications')).data[0].title).toBe('Hello');
  });
});
