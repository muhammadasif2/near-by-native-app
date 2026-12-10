'use client';

import { LocateFixed } from 'lucide-react';
import { useApp, useLocate } from '@/client/hooks';

const MESSAGES = {
  idle: 'Allow location access to see what is around you.',
  denied: 'Location access is blocked. Allow it in your browser’s site settings, or search for a city.',
  unavailable: 'Your position is unavailable. Check that location services (GPS) are on.',
  timeout: 'Finding your position took too long.',
  unsupported: 'This browser cannot share your location here. Search for a city instead.',
};

export default function LocationNotice() {
  const { locationStatus } = useApp();
  const locate = useLocate();
  if (locationStatus === 'ready') return null;
  if (locationStatus === 'locating') return <p className="notice">Finding your location…</p>;
  return (
    <div className="notice" role="status">
      <span>{MESSAGES[locationStatus]}</span>
      {locationStatus !== 'unsupported' && (
        <button type="button" className="button small" onClick={locate}>
          <LocateFixed size={15} aria-hidden="true" /> Use my location
        </button>
      )}
    </div>
  );
}
