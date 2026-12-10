import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { increment } from './cache.js';
import { env } from './env.js';
import { HttpError } from './errors.js';
import { ACCESS_COOKIE, clearSessionCookies, setSessionCookies, userFromToken } from './session.js';

const CODES = {
  400: 'BAD_REQUEST',
  401: 'UNAUTHORIZED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
  429: 'RATE_LIMITED',
  502: 'UPSTREAM_ERROR',
  503: 'SERVICE_UNAVAILABLE',
};
const MAX_BODY_BYTES = 100_000;

export class Paginated {
  constructor(items, total, page, pageSize) {
    this.items = items;
    this.meta = { page, pageSize, total, hasMore: page * pageSize < total };
  }
}

/** A result that also sets or clears the session cookies. */
export class SessionResult {
  constructor(data, tokens) {
    this.data = data;
    this.tokens = tokens;
  }
}

function failure(status, message, details) {
  return NextResponse.json(
    { success: false, error: { code: CODES[status] ?? 'INTERNAL_ERROR', message, details } },
    { status },
  );
}

/** Cross-site requests must not be able to act with a visitor's cookies. */
function assertSameOrigin(request) {
  if (request.method === 'GET' || request.method === 'HEAD') return;
  const origin = request.headers.get('origin');
  if (!origin) return; // Non-browser clients send no Origin and carry no ambient cookies.
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (URL.parse(origin)?.host !== host) throw new HttpError(403, 'Cross-origin request refused.');
}

export async function rateLimit(bucket, limit) {
  if ((await increment(`rate:${bucket}`, 60)) > limit) {
    throw new HttpError(429, 'Too many requests. Please wait a minute and try again.');
  }
}

async function readBody(request, schema) {
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new HttpError(400, 'The request is too large.');
  let json = {};
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      throw new HttpError(400, 'The request body is not valid JSON.');
    }
  }
  return schema.parse(json);
}

/**
 * Wraps a route handler with rate limiting, same-origin checks, authentication,
 * validation and the response envelope.
 *
 * auth: 'public' (user attached if signed in), 'user', or an array of roles.
 */
export function route({ auth = 'public', body, query, limit }, handler) {
  return async (request, context) => {
    try {
      const ip = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim() ?? 'local';
      await rateLimit(
        `${limit ? request.nextUrl.pathname : 'api'}:${ip}`,
        limit === 'auth' ? env().AUTH_RATE_LIMIT_PER_MINUTE : env().RATE_LIMIT_PER_MINUTE,
      );
      assertSameOrigin(request);

      const user = await userFromToken(request.cookies.get(ACCESS_COOKIE)?.value);
      if (auth !== 'public') {
        if (!user) throw new HttpError(401, 'Sign in to continue.');
        if (Array.isArray(auth) && !auth.includes(user.role)) {
          throw new HttpError(403, 'You do not have permission to do that.');
        }
      }

      const result = await handler({
        request,
        user,
        params: context?.params ? await context.params : {},
        query: query ? query.parse(Object.fromEntries(request.nextUrl.searchParams)) : {},
        body: body ? await readBody(request, body) : undefined,
      });

      if (result instanceof Paginated) {
        return NextResponse.json({ success: true, data: result.items, meta: result.meta });
      }
      if (result instanceof SessionResult) {
        const response = NextResponse.json({ success: true, data: result.data ?? null });
        if (result.tokens) setSessionCookies(response, result.tokens);
        else clearSessionCookies(response);
        return response;
      }
      return NextResponse.json({ success: true, data: result ?? null });
    } catch (error) {
      if (error instanceof ZodError) {
        const details = error.issues.map((i) => `${i.path.join('.') || 'request'}: ${i.message}`);
        return failure(400, 'Some fields are invalid.', details);
      }
      if (error instanceof HttpError) return failure(error.status, error.message, error.details);
      if (error?.code === 'P2025') return failure(404, 'Not found.');
      if (error?.code === 'P2002') return failure(409, 'That already exists.');
      console.error(error);
      return failure(500, 'Something went wrong. Please try again.');
    }
  };
}
