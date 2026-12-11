import { supportEmail } from '@/server/services/support';

export const metadata = { title: 'Privacy Policy' };
export const dynamic = 'force-dynamic';

export default async function PrivacyPage() {
  const email = await supportEmail();
  return (
    <article className="page">
      <h1>Privacy Policy</h1>
      <p>This policy covers the NearbyNow website and the NearbyNow mobile app. Last updated 11 December 2026.</p>
      <h2>Location</h2>
      <p>
        With your permission, your browser or phone shares your position while you use NearbyNow. It is sent to our
        server to find nearby places, roadside helpers and routes. We do not track you in the background or store your
        position history. Your preferences are kept on your device. You can switch location off at any time and search by
        a place name instead.
      </p>
      <h2>Services we rely on</h2>
      {process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY ? (
        <p>
          Maps and place results come from Google Maps Platform, which receives your search area and, when the map loads,
          your IP address. See the <a href="https://policies.google.com/privacy">Google Privacy Policy</a>. Routes are
          calculated by OpenStreetMap-based OSRM, which receives the start and destination.
        </p>
      ) : (
        <p>
          Search areas are sent to OpenStreetMap-based services (Overpass, Nominatim and OSRM routing) to return places
          and routes. Map images are loaded from OpenStreetMap, which sees your IP address.
        </p>
      )}
      <p>
        Our hosting and database providers process requests for us and may keep short-lived technical logs, including IP
        addresses. We use IP addresses to limit abuse. We do not sell your data or show advertising.
      </p>
      <p>Opening WhatsApp, a phone call or a navigation app shares with it what you choose to send.</p>
      <h2>Shops you list</h2>
      <p>
        A shop added without an account is public: its name, phone number, WhatsApp number, location, services, hours
        and rate. In the app, the private key that manages it is kept in your phone&apos;s secure storage. Removing the
        shop from My shop hides it from everyone. We keep a hidden record to prevent abuse; contact us to have it erased.
      </p>
      <h2>Account data</h2>
      <p>
        If you register on the website we store your email, name, optional phone number, a hashed password, saved places
        and reviews. Search words are recorded to improve results, linked to your account if you are signed in. Sign-in
        uses cookies that page scripts cannot read. You can clear your search history or delete your account in Settings.
      </p>
      <h2>Contact and deletion requests</h2>
      <p>
        {email ? (
          <>
            Write to <a href={`mailto:${email}`}>{email}</a> to ask what we hold about you or to have it deleted.
          </>
        ) : (
          'Contact the operator of this site to ask what is held about you or to have it deleted.'
        )}
      </p>
    </article>
  );
}
