import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as roadside } from '@/app/api/v1/roadside/route';
import { DELETE as remove, GET as mine, PATCH as setAvailable } from '@/app/api/v1/shops/mine/route';
import { POST as register } from '@/app/api/v1/shops/route';
import { db } from '@/server/db';
import { client } from './helpers';

const body = {
  name: 'No Account Tyres',
  type: 'tyre-shops',
  phone: '0300 0000000',
  services: ['puncture'],
  latitude: 31.5,
  longitude: 74.3,
};
const add = (extra) => client().call(register, '/api/v1/shops', { method: 'POST', body: { ...body, ...extra } });
const manage = (handler, key, options) =>
  client().call(handler, '/api/v1/shops/mine', { ...options, headers: { 'x-shop-key': key } });
const helpers = async () => (await client().call(roadside, '/api/v1/roadside?lat=31.5&lng=74.3')).data;

beforeAll(() => db().business.deleteMany());
afterAll(() => db().$disconnect());

describe('shops added without an account', () => {
  it('lists a shop at once and manages it only with its private key', async () => {
    expect((await add({ services: [] })).status).toBe(400);
    expect((await add({ phone: '123' })).status).toBe(400);

    const { data } = await add({ roadsideVerified: true });
    const [listed] = await helpers();
    expect(listed).toMatchObject({ name: 'No Account Tyres', phone: '+923000000000', verified: false });
    expect((await add({ name: 'Copy' })).status).toBe(409);
    expect((await db().business.findFirst()).manageKeyHash).not.toBe(data.key);

    expect((await manage(mine, 'wrong-key')).status).toBe(404);
    const off = await manage(setAvailable, data.key, { method: 'PATCH', body: { available: false } });
    expect(off.data.available).toBe(false);
    expect(await helpers()).toEqual([]);

    await manage(remove, data.key, { method: 'DELETE' });
    expect((await manage(mine, data.key)).status).toBe(404);
  });
});
