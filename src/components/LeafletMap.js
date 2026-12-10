'use client';

import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useEffect, useMemo, useRef } from 'react';
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import Link from 'next/link';
import { distanceMeters, formatDistance } from '@/lib/geo';
import { placeHref } from './PlaceCard';

const pin = (color, active) =>
  L.divIcon({
    className: '',
    html: `<span class="pin${active ? ' active' : ''}" style="background:${/^#[0-9a-f]{6}$/i.test(color) ? color : '#0f6fff'}"></span>`,
    iconSize: [26, 26],
    iconAnchor: [13, 26],
    popupAnchor: [0, -24],
  });

const toLatLng = (c) => [c.latitude, c.longitude];

/** Follows the search centre, and reports moves the visitor makes. */
function Viewport({ center, zoom, path, onMoved }) {
  const map = useMap();
  const reported = useRef(null);

  useEffect(() => {
    if (!center) return;
    // Skip centres that came from the visitor dragging, or the map would jump back.
    if (reported.current && distanceMeters(reported.current, center) < 1) return;
    map.setView(toLatLng(center), Math.max(map.getZoom(), zoom));
  }, [map, center, zoom]);

  useEffect(() => {
    if (path?.length) map.fitBounds(path.map(toLatLng), { padding: [40, 40] });
  }, [map, path]);

  useEffect(() => {
    // The container can change size when switching between map and list.
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(map.getContainer());
    return () => observer.disconnect();
  }, [map]);

  useMapEvents({
    dragend() {
      const { lat, lng } = map.getCenter().wrap();
      reported.current = { latitude: lat, longitude: lng };
      onMoved?.(reported.current);
    },
  });
  return null;
}

export default function LeafletMap({ center, device, places = [], categories = [], activeRef, path, zoom = 14, onMoved }) {
  const colors = useMemo(() => new Map(categories.map((c) => [c.slug, c.color])), [categories]);
  return (
    <MapContainer
      className="map"
      center={center ? toLatLng(center) : [25, 40]}
      zoom={center ? zoom : 2}
      worldCopyJump
    >
      <TileLayer
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        maxZoom={19}
      />
      <Viewport center={center} zoom={zoom} path={path} onMoved={onMoved} />
      {device && (
        <CircleMarker center={toLatLng(device)} radius={8} pathOptions={{ color: '#fff', fillColor: '#1c7ed6', fillOpacity: 1, weight: 3 }}>
          <Popup>You are here</Popup>
        </CircleMarker>
      )}
      {places.map((place) => (
        <Marker
          key={place.ref}
          position={toLatLng(place.coordinates)}
          title={place.name}
          icon={pin(colors.get(place.categorySlug), place.ref === activeRef)}
          zIndexOffset={place.ref === activeRef ? 1000 : 0}
        >
          <Popup>
            <strong>{place.name}</strong>
            <br />
            {place.distanceMeters !== null && <>{formatDistance(place.distanceMeters)} · </>}
            {!place.noDetails && <Link href={placeHref(place.ref)}>View details</Link>}
          </Popup>
        </Marker>
      ))}
      {path && <Polyline positions={path.map(toLatLng)} pathOptions={{ color: '#0f6fff', weight: 5 }} />}
    </MapContainer>
  );
}
