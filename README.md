# NearbyNow

Location-based discovery and navigation website. One Next.js app (JavaScript) containing the site,
the admin dashboard and the REST API, backed by PostgreSQL + PostGIS, with OpenStreetMap data.

## Requirements

- Node.js 24.7 or newer (`nvm use`)
- PostgreSQL 16+ with PostGIS, and optionally Redis

## Database

Choose one.

**Docker**

```bash
cp infrastructure/docker/.env.example infrastructure/docker/.env   # set a password
docker compose -f infrastructure/docker/docker-compose.yml up -d
```

**Without Docker** (used on the first development machine, an Intel Mac): PostgreSQL, PostGIS and
Redis from conda-forge, installed into `.local/` with [micromamba](https://mamba.readthedocs.io/):

```bash
micromamba create -p .local/env -c conda-forge postgresql=17 postgis redis-server
POSTGRES_PASSWORD=your-password npm run db:local -- setup
```

After a reboot, start them again with:

```bash
npm run db:local -- start
```

**Existing server**: create two databases (`nearbynow`, `nearbynow_test`). The migration runs
`CREATE EXTENSION postgis`, which needs permission to create extensions.

## Run

```bash
cp .env.example .env    # first time only: set DATABASE_URL and JWT_SECRET
npm install
npm run db:generate
npm run db:deploy
npm run db:seed
npm run dev
```

- Site: http://localhost:3000
- Admin: http://localhost:3000/admin (account from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`)
- Health: http://localhost:3000/api/v1/health

Browsers share location only on `localhost` or HTTPS, so testing from a phone needs HTTPS.

Without `SMTP_URL`, verification and password reset codes are printed in the `npm run dev` console.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Unit and component tests |
| `npm run test:integration` | API tests against `TEST_DATABASE_URL` (its schema is wiped each run) |
| `npm run lint` | ESLint |
| `npm run db:migrate` | Create a migration after editing `prisma/schema.prisma` |

## Layout

```
src/app/(site)     public pages
src/app/admin      admin dashboard (Ant Design)
src/app/api/v1     route handlers
src/server         services, providers, auth, validation
src/components     UI
src/client         API client, Redux store, hooks
src/lib            code shared by browser and server
prisma             schema, migrations, seed
```

## Roadside help

`/help` lists application listings that can help right now with a puncture, breakdown, battery,
fuel or towing. A listing appears when **Roadside help offered** is filled in and **Available now**
is on (Admin → Businesses), and it is not outside its opening hours. WhatsApp links carry the
visitor's position only if the browser shared it, as a `/location#lat,lng` link to this site's
map (the link works for others only once the site is deployed). **Call on WhatsApp** opens the chat;
WhatsApp offers no link that starts a call.

Anyone can list a shop at `/add-shop` without an account. It is public at once and shown as **Not
verified** until an admin switches **Verified** on. The shopkeeper gets a private link to `/my-shop`
to switch availability or remove the shop; only a hash of the link's key is stored, so a lost link
cannot be recovered (an admin can still edit the shop). Before a public launch consider approving
new shops first, because nothing proves the phone number belongs to the person adding it.

## Map data providers

External places go through a provider object (`src/server/providers/index.js`) with
`searchNearby`, `searchByText`, `getPlaceDetails` and `geocode`. Application-owned listings are
still shown when the provider fails.

### Google (recommended)

1. In Google Cloud, enable billing, **Places API (New)** and **Maps JavaScript API**.
2. Create a server key restricted to Places API (New), and a second browser key restricted to Maps
   JavaScript API and your site's address (for development, `http://localhost:3000/*`).
3. Add to `.env`, then restart `npm run dev`:

```
PLACES_PROVIDER=google
GOOGLE_MAPS_API_KEY=your-server-key
NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY=your-browser-key
```

Google charges per request and allows storing only place ids, so results are not cached and one
search returns at most 20 places. Set a budget alert and quotas in Google Cloud.

### OpenStreetMap (default, free)

Only the distance filter is shown: this data has no ratings, prices or live opening status.

The public Overpass, Nominatim, OSRM and tile servers have fair-use limits and no uptime guarantee,
and are often unavailable. For production host your own or use a paid host, and set the URLs in
`.env`. Directions use OSRM with either provider.

### Overture Maps (free, kept in our database)

Open places data that fills gaps in the provider's results, for example in new neighbourhoods.
Download a country once, import it, and repeat every few months to refresh it (a release is
published monthly). The import replaces that country's rows.

```
python3 -m venv .local/overture && .local/overture/bin/pip install overturemaps
.local/overture/bin/python infrastructure/data/download-places.py PK 60.87,23.69,77.84,37.10 .local/places-PK.jsonl
npm run places:import -- .local/places-PK.jsonl
```

For another country, change the two-letter code, the box (west,south,east,north) and the file name.
Run the import against the production database too. The data is licensed under CDLA Permissive 2.0
and Apache 2.0 depending on the source ([attribution](https://docs.overturemaps.org/attribution/)).
It can be incomplete or out of date.

## Production

Step-by-step hosting and Play Store guide (Roman Urdu): [DEPLOY.md](DEPLOY.md).

```bash
docker build -t nearbynow .
```

Set `NODE_ENV=production`, a strong `JWT_SECRET`, `SMTP_URL`, and serve over HTTPS. Run
`npm run db:deploy` and `npm run db:seed` once per release. Put a reverse proxy in front that sets
`X-Forwarded-For`; rate limiting relies on it.

## Not included

- Native mobile apps (the site is responsive for phones)
- Push notifications (notifications appear inside the site)
- Reviewed legal text: the Privacy Policy and Terms are drafts

See [docs/api.md](docs/api.md) for the API.

## Mobile app

React Native (Expo) app in `mobile/`. See [mobile/README.md](mobile/README.md).
