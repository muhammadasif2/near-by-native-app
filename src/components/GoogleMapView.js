'use client';

import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map,
  Pin,
  useMap,
} from '@vis.gl/react-google-maps';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { distanceMeters, formatDistance } from '@/lib/geo';
import { placeHref } from './PlaceCard';

const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_BROWSER_KEY;
const MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAP_ID || 'DEMO_MAP_ID';

const toLatLng = (c) => ({ lat: c.latitude, lng: c.longitude });

/** Follows the search centre and draws the route. */
function Viewport({ center, zoom, path, reported }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !center) return;
    // Skip centres that came from the visitor dragging, or the map would jump back.
    if (reported.current && distanceMeters(reported.current, center) < 1) return;
    map.setCenter(toLatLng(center));
    if (map.getZoom() < zoom) map.setZoom(zoom);
  }, [map, center, zoom, reported]);

  useEffect(() => {
    if (!map || !path?.length) return undefined;
    const points = path.map(toLatLng);
    const line = new window.google.maps.Polyline({
      map,
      path: points,
      strokeColor: '#0f6fff',
      strokeWeight: 5,
    });
    const bounds = new window.google.maps.LatLngBounds();
    points.forEach((point) => bounds.extend(point));
    map.fitBounds(bounds, 40);
    return () => line.setMap(null);
  }, [map, path]);

  return null;
}

export default function GoogleMapView({
  center,
  device,
  places = [],
  categories = [],
  activeRef,
  path,
  zoom = 14,
  onMoved,
}) {
  const reported = useRef(null);
  const [selected, setSelected] = useState(null);
  const [failed, setFailed] = useState(false);
  const colors = useMemo(() => new window.Map(categories.map((c) => [c.slug, c.color])), [categories]);
  const open = places.find((place) => place.ref === selected);

  // Google reports a rejected key through this global callback.
  useEffect(() => {
    window.gm_authFailure = () => setFailed(true);
    return () => delete window.gm_authFailure;
  }, []);

  if (failed) {
    return (
      <div className="map state" role="alert">
        <p>
          Google Maps could not load. Check that “Maps JavaScript API” and billing are enabled and
          that the browser key allows this address.
        </p>
      </div>
    );
  }

  return (
    <APIProvider apiKey={API_KEY} onError={() => setFailed(true)}>
      <Map
        className="map"
        mapId={MAP_ID}
        defaultCenter={center ? toLatLng(center) : { lat: 25, lng: 40 }}
        defaultZoom={center ? zoom : 2}
        gestureHandling="greedy"
        streetViewControl={false}
        mapTypeControl={false}
        fullscreenControl={false}
        onDragend={(event) => {
          const next = event.map.getCenter();
          reported.current = { latitude: next.lat(), longitude: next.lng() };
          onMoved?.(reported.current);
        }}
      >
        <Viewport center={center} zoom={zoom} path={path} reported={reported} />
        {device && (
          <AdvancedMarker position={toLatLng(device)} title="You are here">
            <span className="me-dot" />
          </AdvancedMarker>
        )}
        {places.map((place) => (
          <AdvancedMarker
            key={place.ref}
            position={toLatLng(place.coordinates)}
            title={place.name}
            zIndex={place.ref === activeRef ? 1000 : undefined}
            onClick={() => setSelected(place.ref)}
          >
            <Pin
              background={colors.get(place.categorySlug) ?? '#0f6fff'}
              borderColor="#fff"
              glyphColor="#fff"
              scale={place.ref === activeRef ? 1.35 : 1}
            />
          </AdvancedMarker>
        ))}
        {open && (
          <InfoWindow position={toLatLng(open.coordinates)} onCloseClick={() => setSelected(null)}>
            <div style={{ color: '#17202a' }}>
              <strong>{open.name}</strong>
              <br />
              {open.distanceMeters !== null && <>{formatDistance(open.distanceMeters)} · </>}
              {!open.noDetails && <Link href={placeHref(open.ref)}>View details</Link>}
            </div>
          </InfoWindow>
        )}
      </Map>
    </APIProvider>
  );
}
