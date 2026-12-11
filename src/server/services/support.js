import { db } from '../db.js';

/** The contact address set by the admin, or null. */
export async function supportEmail() {
  try {
    const row = await db().appConfig.findUnique({ where: { key: 'support_email' } });
    return row?.value || null;
  } catch {
    return null;
  }
}
