'use client';

import { useQuery } from '@tanstack/react-query';
import { Bike, Car, ExternalLink, Footprints } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/client/api';
import { useApp, useCategories, useLocate } from '@/client/hooks';
import { formatDistance, formatDuration } from '@/lib/geo';
import LocationNotice from './LocationNotice';
import Map from './Map';
import { placeHref } from './PlaceCard';
import { Empty, ErrorState, Skeletons } from './States';

const MODES = [
  ['driving', 'Drive', Car, 'driving'],
  ['walking', 'Walk', Footprints, 'walking'],
  ['cycling', 'Cycle', Bike, 'bicycling'],
];

/** Routes to a listed place (?ref=) or to a position someone shared (point). */
export default function DirectionsScreen({ point = null }) {
  const query = useSearchParams().get('ref');
  const ref = point ? null : query;
  const { hydrated, device, locationStatus } = useApp();
  const locate = useLocate();
  const categories = useCategories();
  const [mode, setMode] = useState('driving');

  useEffect(() => {
    if (hydrated && !device && locationStatus === 'idle') locate();
  }, [hydrated, device, locationStatus, locate]);

  const place = useQuery({
    queryKey: ['place', ref, null],
    queryFn: () => api.get('/places/details', { ref }),
    enabled: Boolean(ref),
  });
  const destination = point ?? place.data?.coordinates;
  const pins = useMemo(() => {
    if (!point) return place.data ? [place.data] : [];
    return [{ ref: 'shared', name: 'Customer is here', coordinates: point, distanceMeters: null, noDetails: true }];
  }, [point, place.data]);
  const route = useQuery({
    queryKey: ['route', device, destination, mode],
    queryFn: () =>
      api.get('/directions', {
        fromLat: device.latitude,
        fromLng: device.longitude,
        toLat: destination.latitude,
        toLng: destination.longitude,
        mode,
      }),
    enabled: Boolean(device && destination),
  });

  if (!point && !ref) return <Empty title="No destination selected" />;
  if (!point && place.isPending) return <div className="page"><Skeletons count={3} /></div>;
  if (!point && place.isError) return <ErrorState error={place.error} onRetry={place.refetch} />;

  const external = `https://www.google.com/maps/dir/?api=1&destination=${destination.latitude},${destination.longitude}&travelmode=${MODES.find((m) => m[0] === mode)[3]}`;

  return (
    <div className="page">
      {point ? (
        <h1>Customer needs help here</h1>
      ) : (
        <h1>
          Directions to <Link href={placeHref(ref)}>{place.data.name}</Link>
        </h1>
      )}
      <LocationNotice />
      <div className="chips" role="radiogroup" aria-label="Travel mode">
        {MODES.map(([value, label, Icon]) => (
          <button type="button" key={value} role="radio" aria-checked={mode === value} className={`chip${mode === value ? ' selected' : ''}`} onClick={() => setMode(value)}>
            <Icon size={15} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>
      {route.isLoading && <p className="muted">Calculating route…</p>}
      {route.isError && <p className="notice warning">{route.error.message}</p>}
      {route.data && (
        <p className="card route-summary">
          <strong>{formatDuration(route.data.durationSeconds)}</strong>
          <span>{formatDistance(route.data.distanceMeters)}</span>
        </p>
      )}
      <div className="route-map">
        <Map center={destination} device={device} places={pins} categories={categories.data} path={route.data?.path} />
      </div>
      <a className="button block" href={external} target="_blank" rel="noopener noreferrer">
        <ExternalLink size={16} aria-hidden="true" /> Start turn-by-turn in Google Maps
      </a>
      {route.data && <p className="attribution">{route.data.attribution}. Estimates exclude live traffic.</p>}
    </div>
  );
}
