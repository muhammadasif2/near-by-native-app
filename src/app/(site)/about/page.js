import { db } from '@/server/db';

export const metadata = { title: 'About' };
export const dynamic = 'force-dynamic';

async function supportEmail() {
  try {
    const row = await db().appConfig.findUnique({ where: { key: 'support_email' } });
    return row?.value || null;
  } catch {
    return null;
  }
}

export default async function AboutPage() {
  const email = await supportEmail();
  return (
    <article className="page">
      <h1>About NearbyNow</h1>
      <p>NearbyNow helps you find useful places and services around you, in any city.</p>
      <p>
        Map data and many listings come from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> and its
        contributors. Details can be incomplete or out of date, so confirm important information with the business.
      </p>
      {email && (
        <p>
          Contact: <a href={`mailto:${email}`}>{email}</a>
        </p>
      )}
    </article>
  );
}
