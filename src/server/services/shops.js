import { isOpenNow } from '../../lib/hours.js';
import { randomToken, sha256 } from '../crypto.js';
import { db } from '../db.js';
import { conflict, notFound } from '../errors.js';

const toShop = (b) => ({
  id: b.id,
  name: b.name,
  services: b.roadsideServices,
  available: b.roadsideAvailable,
  // Customers do not see a shop outside its opening hours, even when switched on.
  closedByHours: isOpenNow(b.hours, b.timezone) === false,
});

/**
 * Lists a shop without an account. The returned key is the only way to manage it
 * and only its hash is stored. New shops are public at once, marked unverified.
 */
export async function registerShop(input) {
  const { type, phone, services, rate, latitude, longitude, address, city, opensAt, closesAt, ...fields } = input;
  const duplicate = await db().business.findFirst({ where: { phone, ownedByApp: true, deletedAt: null } });
  if (duplicate) throw conflict('This phone number already has a shop. Ask the site admin if it is yours.');
  const category = await db().category.findUniqueOrThrow({ where: { slug: type } });
  const hours =
    opensAt === undefined ? [] : [0, 1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({ dayOfWeek, opensAt, closesAt }));
  const key = randomToken();
  const shop = await db().business.create({
    data: {
      ...fields,
      categoryId: category.id,
      phone,
      whatsapp: phone,
      roadsideServices: services,
      roadsideRate: rate || null,
      roadsideAvailable: true,
      manageKeyHash: sha256(key),
      location: { create: { latitude, longitude, address, city } },
      hours: { create: hours },
    },
    include: { hours: true },
  });
  return { key, shop: toShop(shop) };
}

async function shopFor(key) {
  const shop = key
    ? await db().business.findFirst({
        where: { manageKeyHash: sha256(key), active: true, deletedAt: null },
        include: { hours: true },
      })
    : null;
  if (!shop) throw notFound('This shop link no longer works.');
  return shop;
}

export const getShop = async (key) => toShop(await shopFor(key));

/** The link holder may switch availability or remove the shop; admins edit the rest. */
export async function setAvailability(key, available) {
  const { id } = await shopFor(key);
  return toShop(
    await db().business.update({ where: { id }, data: { roadsideAvailable: available }, include: { hours: true } }),
  );
}

export async function removeShop(key) {
  const { id } = await shopFor(key);
  await db().business.update({
    where: { id },
    data: { active: false, deletedAt: new Date(), roadsideAvailable: false, manageKeyHash: null },
  });
}
