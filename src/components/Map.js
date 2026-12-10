'use client';

import dynamic from 'next/dynamic';

// next/dynamic requires its options to be written inline, hence the repetition.
const loading = () => <div className="map skeleton" aria-label="Loading map" />;

const GoogleMapView = dynamic(() => import('./GoogleMapView'), { ssr: false, loading });
const LeafletMap = dynamic(() => import('./LeafletMap'), { ssr: false, loading });

/**
 * Google Map when a browser key is configured (required for Google place data),
 * otherwise OpenStreetMap. Both need the browser, so they load on the client only.
 */
export default process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY ? GoogleMapView : LeafletMap;
