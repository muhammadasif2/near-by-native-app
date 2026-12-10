import { env } from '../env.js';
import { googleProvider } from './google.js';
import { osmProvider } from './osm.js';

const providers = { osm: osmProvider, google: googleProvider };

/**
 * The active places provider, or null when external data is disabled.
 * Add a provider by implementing the same shape as osmProvider and registering it here.
 */
export function placesProvider() {
  return providers[env().PLACES_PROVIDER] ?? null;
}
