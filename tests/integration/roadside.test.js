import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as roadside } from '@/app/api/v1/roadside/route';
import { parsePoint, whatsappHref } from '@/lib/roadside';
import { db } from '@/server/db';
import { client } from './helpers';

const add = (name, extra, latitude = 31.521) =>
  db().business.create({
    data: {
      name,
      roadsideServices: ['puncture'],
      roadsideAvailable: true,
      location: { create: { latitude, longitude: 74.3587 } },
      ...extra,
    },
  });
const find = (query = '') => client().call(roadside, `/api/v1/roadside?lat=31.5204&lng=74.3587${query}`);

beforeAll(async () => {
  await db().business.deleteMany();
  await add('Near helper', { comesToYou: true, roadsideRate: 'from 300', whatsapp: '+920000000000' });
  await add('Far helper', { roadsideServices: ['towing'] }, 31.56);
  await add('Off duty', { roadsideAvailable: false });
  await add('Removed', { deletedAt: new Date() });
  await add('Out of range', {}, 32.5);
});
afterAll(() => db().$disconnect());

describe('roadside help', () => {
  it('lists only available helpers in range, nearest first', async () => {
    const result = await find();
    expect(result.data.map((h) => h.name)).toEqual(['Near helper', 'Far helper']);
    expect(result.data[0]).toMatchObject({ comesToYou: true, rate: 'from 300', verified: false });
  });

  it('filters by the problem and rejects unknown ones', async () => {
    expect((await find('&need=towing')).data.map((h) => h.name)).toEqual(['Far helper']);
    expect((await find('&need=magic')).status).toBe(400);
  });

  it('shares the position as a link to this site, only when it is known', () => {
    const shared = whatsappHref('+920000000000', 'puncture', { latitude: 31.5, longitude: 74.3 }, 'https://site.test');
    expect(shared).toContain('https://wa.me/920000000000?text=');
    expect(decodeURIComponent(shared)).toContain('https://site.test/location#31.500000,74.300000');
    expect(decodeURIComponent(shared)).not.toContain('google');
    expect(decodeURIComponent(whatsappHref('+920000000000', null, null, 'https://site.test'))).not.toContain('location');
    expect(parsePoint('#31.500000,74.300000')).toEqual({ latitude: 31.5, longitude: 74.3 });
    expect(parsePoint('#99,74')).toBeNull();
    expect(parsePoint('#abc')).toBeNull();
  });
});
