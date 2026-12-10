import { env } from '../env.js';
import { HttpError } from '../errors.js';
import { providerJson, ProviderError } from './fetch.js';

const endpoint = (mode) =>
  ({
    driving: env().OSRM_DRIVING_URL,
    walking: env().OSRM_WALKING_URL,
    cycling: env().OSRM_CYCLING_URL,
  })[mode];

export async function getRoute(from, to, mode) {
  const base = endpoint(mode);
  if (base === 'off') throw new HttpError(400, `${mode} directions are not supported.`);
  const path = `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`;
  let data;
  try {
    data = await providerJson(`${base}/${path}?overview=full&geometries=geojson`);
  } catch (error) {
    if (!(error instanceof ProviderError)) throw error;
    throw new HttpError(503, 'Directions are temporarily unavailable. Try again shortly.');
  }
  const [best] = data.routes ?? [];
  if (!best) throw new HttpError(404, 'No route was found between those points.');
  return {
    mode,
    distanceMeters: best.distance,
    durationSeconds: best.duration,
    path: best.geometry.coordinates.map(([longitude, latitude]) => ({ latitude, longitude })),
    provider: 'osrm',
    attribution: '© OpenStreetMap contributors, routing by OSRM (FOSSGIS)',
  };
}
