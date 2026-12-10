import Constants from 'expo-constants';

// In development the website runs on the same computer as Expo.
const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
export const SITE_URL = (process.env.EXPO_PUBLIC_API_URL || (devHost ? `http://${devHost}:3000` : '')).replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, message, details) {
    super(details?.length ? `${message} ${details.join(', ')}` : message);
    this.status = status;
  }
}

export async function api(path, { query, method = 'GET', body, shopKey, signal } = {}) {
  const params = Object.entries(query ?? {})
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${key}=${encodeURIComponent(value)}`)
    .join('&');
  // A slow map service must not leave a spinner running for ever.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45_000);
  signal?.addEventListener('abort', () => controller.abort());
  let response;
  try {
    response = await fetch(`${SITE_URL}/api/v1${path}${params ? `?${params}` : ''}`, {
      method,
      signal: controller.signal,
      headers: {
        ...(body && { 'Content-Type': 'application/json' }),
        ...(shopKey && { 'x-shop-key': shopKey }),
      },
      body: body && JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Cannot reach the server. Check your internet connection and try again.');
  } finally {
    clearTimeout(timer);
  }
  const json = await response.json().catch(() => null);
  if (!response.ok || !json?.success) {
    throw new ApiError(response.status, json?.error?.message ?? 'The request failed.', json?.error?.details);
  }
  return json.data;
}
