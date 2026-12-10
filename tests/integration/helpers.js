import { NextRequest } from 'next/server';

/** Calls a route handler as Next.js would, keeping cookies between calls. */
export function client() {
  const jar = new Map();
  return {
    jar,
    async call(handler, path, { method = 'GET', body, params, headers } = {}) {
      const request = new NextRequest(`http://localhost${path}`, {
        method,
        headers: {
          host: 'localhost',
          cookie: [...jar].map(([k, v]) => `${k}=${v}`).join('; '),
          ...headers,
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const response = await handler(request, { params: Promise.resolve(params ?? {}) });
      for (const cookie of response.cookies.getAll()) {
        if (cookie.value) jar.set(cookie.name, cookie.value);
        else jar.delete(cookie.name);
      }
      return { status: response.status, ...(await response.json()) };
    },
  };
}
