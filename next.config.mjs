const dev = process.env.NODE_ENV !== 'production';
// Google's script hosts are allowed only when its map is in use.
const google = Boolean(process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY);
const googleHosts = 'https://*.googleapis.com https://*.gstatic.com';
const allow = (hosts) => (google ? ` ${hosts}` : '');

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}${allow(googleHosts)}`,
  `style-src 'self' 'unsafe-inline'${allow('https://fonts.googleapis.com')}`,
  "img-src 'self' data: blob: https:",
  `font-src 'self' data:${allow('https://fonts.gstatic.com')}`,
  `connect-src 'self' https://api.cloudinary.com${dev ? ' ws:' : ''}${allow(`${googleHosts} data: blob:`)}`,
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

const securityHeaders = [
  { key: 'Content-Security-Policy', value: csp },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  // OpenStreetMap's tile policy requires a referrer.
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'geolocation=(self), camera=(), microphone=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  async headers() {
    return [{ source: '/(.*)', headers: securityHeaders }];
  },
};

export default nextConfig;
