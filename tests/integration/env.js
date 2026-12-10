import 'dotenv/config';

// Tests run against their own database and never reach real external services.
if (!process.env.TEST_DATABASE_URL) throw new Error('Set TEST_DATABASE_URL to run integration tests.');
Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL: process.env.TEST_DATABASE_URL,
  REDIS_URL: '',
  JWT_SECRET: 'test-only-secret-test-only-secret-1234',
  SMTP_URL: '',
  RATE_LIMIT_PER_MINUTE: '10000',
  AUTH_RATE_LIMIT_PER_MINUTE: '1000',
  PROVIDER_CACHE_TTL_SECONDS: '0',
  PLACES_PROVIDER: 'osm',
  OVERPASS_URL: 'https://overpass.test/api',
});
