const SIGNED_IN = 'nn.signedIn';
const REFRESHED_AT = 'nn.refreshedAt';

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const hasSessionHint = () => typeof window !== 'undefined' && localStorage.getItem(SIGNED_IN) === '1';
export const setSessionHint = (value) =>
  value ? localStorage.setItem(SIGNED_IN, '1') : localStorage.removeItem(SIGNED_IN);

async function send(path, { method = 'GET', body, query, signal } = {}) {
  const params = new URLSearchParams(
    Object.entries(query ?? {}).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== false),
  );
  let response;
  try {
    response = await fetch(`/api/v1${path}${params.size ? `?${params}` : ''}`, {
      method,
      signal,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new ApiError(0, 'You appear to be offline. Check your connection and try again.');
  }
  const json = await response.json().catch(() => null);
  if (!response.ok || !json?.success) {
    throw new ApiError(response.status, json?.error?.message ?? 'The request failed.', json?.error?.details);
  }
  return json;
}

let refreshing = null;
/**
 * One refresh at a time, across tabs: rotating the same refresh token twice is
 * treated by the server as theft and ends the session.
 */
function refreshSession() {
  const run = async () => {
    if (Date.now() - Number(localStorage.getItem(REFRESHED_AT) ?? 0) < 10_000) return;
    await send('/auth/refresh', { method: 'POST' });
    localStorage.setItem(REFRESHED_AT, String(Date.now()));
  };
  refreshing ??= (navigator.locks ? navigator.locks.request('nn.refresh', run) : run()).finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** Returns the full envelope ({ data, meta }). */
export async function request(path, options) {
  try {
    return await send(path, options);
  } catch (error) {
    if (error.status !== 401 || path.startsWith('/auth/') || !hasSessionHint()) throw error;
    try {
      await refreshSession();
    } catch (refreshError) {
      if (refreshError.status === 401) setSessionHint(false);
      throw error;
    }
    return send(path, options);
  }
}

export const api = {
  get: async (path, query, signal) => (await request(path, { query, signal })).data,
  post: async (path, body) => (await request(path, { method: 'POST', body })).data,
  put: async (path, body) => (await request(path, { method: 'PUT', body })).data,
  patch: async (path, body) => (await request(path, { method: 'PATCH', body })).data,
  delete: async (path, body) => (await request(path, { method: 'DELETE', body })).data,
};
