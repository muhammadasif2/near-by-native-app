import { db } from '../db.js';

const REFRESH_MS = 60_000;
let cached = null;

/** Active categories, held briefly because every search needs them. */
export async function allCategories() {
  if (!cached || Date.now() - cached.at > REFRESH_MS) {
    const items = await db().category.findMany({
      where: { active: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    cached = { at: Date.now(), items };
  }
  return cached.items;
}

export function invalidateCategories() {
  cached = null;
}

export async function publicCategories() {
  return (await allCategories()).map(({ id, slug, name, icon, color }) => ({ id, slug, name, icon, color }));
}
