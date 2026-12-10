import { useApi } from '../hooks';
import { useLocation } from '../location';
import GoogleMap, { googleMapsAvailable } from './GoogleMap';
import LeafletMap from './LeafletMap';

/**
 * OpenStreetMap needs no key. When place results come from Google, its terms require them
 * to be drawn on a Google map, so that one is used (or none).
 */
export default function Map({ places = [], delta = 0.05, height = 220, ...props }) {
  const { position } = useLocation();
  const config = useApi('/config');
  if (!config.data && !config.error) return null;
  const shared = { ...props, places, delta, height };
  if (config.data?.placesProvider === 'google') {
    return googleMapsAvailable ? <GoogleMap {...shared} /> : null;
  }
  return <LeafletMap {...shared} user={position} />;
}
