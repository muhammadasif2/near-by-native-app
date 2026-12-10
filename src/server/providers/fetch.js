import { env } from '../env.js';

export class ProviderError extends Error {
  constructor(kind, message, status) {
    super(message);
    this.status = status;
    this.kind = kind; // 'timeout' | 'quota' | 'auth' | 'unavailable'
  }
}

const kindFor = (status) =>
  status === 429 ? 'quota' : status === 401 || status === 403 ? 'auth' : 'unavailable';

/** JSON request with a timeout and a single retry for transient failures only. */
export async function providerJson(url, { timeoutMs, ...init } = {}) {
  const { PROVIDER_TIMEOUT_MS, PROVIDER_USER_AGENT } = env();
  for (let attempt = 0; ; attempt += 1) {
    let error;
    try {
      const response = await fetch(url, {
        ...init,
        headers: { 'User-Agent': PROVIDER_USER_AGENT, Accept: 'application/json', ...init.headers },
        signal: AbortSignal.timeout(timeoutMs ?? PROVIDER_TIMEOUT_MS),
        cache: 'no-store',
      });
      if (response.ok) return await response.json();
      // The provider's own explanation (e.g. "API not enabled") is logged for the operator.
      const detail = await response
        .json()
        .then((body) => body?.error?.message)
        .catch(() => null);
      error = new ProviderError(
        kindFor(response.status),
        `Provider returned ${response.status}${detail ? `: ${detail}` : ''}`,
        response.status,
      );
    } catch (cause) {
      error = new ProviderError(
        cause?.name === 'TimeoutError' ? 'timeout' : 'unavailable',
        cause?.message ?? 'Provider request failed',
      );
    }
    // Retrying a timeout, quota or key error only makes things worse.
    if (error.kind !== 'unavailable' || attempt >= 1) throw error;
    await new Promise((resolve) => setTimeout(resolve, 600));
  }
}

export const providerMessage = (error) =>
  ({
    timeout: 'The map data service took too long, so only NearbyNow listings are shown.',
    quota: 'The map data service is busy right now, so only NearbyNow listings are shown.',
  })[error?.kind] ?? 'The map data service is unavailable, so only NearbyNow listings are shown.';
