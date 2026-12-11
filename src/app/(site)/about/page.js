import { supportEmail } from '@/server/services/support';

export const metadata = { title: 'About' };
export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const email = await supportEmail();
  return (
    <article className="page">
      <h1>About NearbyNow</h1>
      <p>NearbyNow helps you find useful places and services around you, in any city.</p>
      <p>
        Map data and many listings come from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> and its
        contributors, and from <a href="https://docs.overturemaps.org/attribution/">Overture Maps Foundation</a> open
        data. Details can be incomplete or out of date, so confirm important information with the business.
      </p>
      {email && (
        <p>
          Contact: <a href={`mailto:${email}`}>{email}</a>
        </p>
      )}
    </article>
  );
}
