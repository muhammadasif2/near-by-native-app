import { z } from 'zod';

const optional = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const url = (fallback) => optional.transform((value) => value ?? fallback);

const schema = z
  .object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1, 'is required'),
  REDIS_URL: optional,
  JWT_SECRET: z.string().min(32, 'must be at least 32 characters'),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().min(60).default(900),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).default(30),
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().min(1).default(120),
  AUTH_RATE_LIMIT_PER_MINUTE: z.coerce.number().int().min(1).default(10),
  COOKIE_SECURE: optional,

  PLACES_PROVIDER: z.enum(['osm', 'google', 'none']).default('osm'),
  // Server key for Places API (New). Never sent to the browser.
  GOOGLE_MAPS_API_KEY: optional,
  // Browser key for Maps JavaScript API; restrict it to your site's address.
  NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY: optional,
  // Comma-separated; later servers are tried when an earlier one is busy or down.
  OVERPASS_URL: url('https://overpass-api.de/api/interpreter,https://overpass.kumi.systems/api/interpreter'),
  NOMINATIM_URL: url('https://nominatim.openstreetmap.org'),
  OSRM_DRIVING_URL: url('https://routing.openstreetmap.de/routed-car/route/v1/driving'),
  OSRM_WALKING_URL: url('https://routing.openstreetmap.de/routed-foot/route/v1/foot'),
  OSRM_CYCLING_URL: url('https://routing.openstreetmap.de/routed-bike/route/v1/bike'),
  PROVIDER_TIMEOUT_MS: z.coerce.number().int().min(500).default(15000),
  PROVIDER_CACHE_TTL_SECONDS: z.coerce.number().int().min(0).default(900),
  PROVIDER_USER_AGENT: z.string().default('NearbyNow/1.0'),

  SMTP_URL: optional,
  MAIL_FROM: z.string().default('NearbyNow <no-reply@localhost>'),

  CLOUDINARY_CLOUD_NAME: optional,
  CLOUDINARY_API_KEY: optional,
  CLOUDINARY_API_SECRET: optional,
  })
  .superRefine((value, context) => {
    if (value.PLACES_PROVIDER !== 'google') return;
    // Google requires its place results to be shown on a Google map, hence both keys.
    for (const name of ['GOOGLE_MAPS_API_KEY', 'NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY']) {
      if (!value[name]) {
        context.addIssue({
          code: 'custom',
          path: [name],
          message: 'is required when PLACES_PROVIDER=google',
        });
      }
    }
  });

export function parseEnv(raw) {
  const result = schema.safeParse(raw);
  if (!result.success) {
    // Names and rules only, never values.
    const problems = result.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid environment configuration:\n${problems.join('\n')}`);
  }
  return result.data;
}

let cached;
/** Parsed on first use so `next build` does not need secrets. */
export function env() {
  cached ??= parseEnv(process.env);
  return cached;
}
