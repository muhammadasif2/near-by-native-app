export const metadata = { title: 'Privacy Policy' };

export default function PrivacyPage() {
  return (
    <article className="page">
      <h1>Privacy Policy</h1>
      <p className="notice warning">Draft template. Have it reviewed by a lawyer before launch.</p>
      <h2>Location</h2>
      <p>
        With your permission, your browser shares your position while you use the site. It is sent to our server to find
        nearby places. We do not track you in the background or store your position history. Your last search area and
        preferences are kept in your browser.
      </p>
      <p>
        The NearbyNow mobile app asks for your location only while you use it, in the same way. It keeps the private key
        of a shop you manage in your phone&apos;s secure storage.
      </p>
      <h2>Services we rely on</h2>
      {process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY ? (
        <p>
          Maps and place results come from Google Maps Platform, which receives your search area and,
          when the map loads, your IP address. See the{' '}
          <a href="https://policies.google.com/privacy">Google Privacy Policy</a>. Routes are
          calculated by OpenStreetMap-based OSRM, which receives the start and destination.
        </p>
      ) : (
        <p>
          Search areas are sent to OpenStreetMap-based services (Overpass, Nominatim and OSRM
          routing) to return places and routes. Map images are loaded from OpenStreetMap, which sees
          your IP address.
        </p>
      )}
      <p>Opening an external navigation app shares the destination with it.</p>
      <h2>Shops you list</h2>
      <p>
        A shop added without an account is public: its name, phone number, location, services and
        rate. Its owner can remove it from My shop.
      </p>
      <h2>Account data</h2>
      <p>
        If you register we store your email, name, optional phone number, a hashed password, saved places and reviews.
        Search words are recorded to improve results, linked to your account if you are signed in. Sign-in uses cookies
        that page scripts cannot read.
      </p>
      <h2>Your choices</h2>
      <p>You can clear your search history or delete your account in Settings.</p>
    </article>
  );
}
