'use client';

import { useQueries, useQuery } from '@tanstack/react-query';
import { BadgeCheck, MessageCircle, Navigation, Phone, Truck } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api } from '@/client/api';
import { useApp, useCategories, useLocate } from '@/client/hooks';
import { formatDistance } from '@/lib/geo';
import { mapCategoriesFor, ROADSIDE_SERVICES, serviceLabel, whatsappChat, whatsappHref } from '@/lib/roadside';
import LocationNotice from './LocationNotice';
import PlaceCard, { placeHref } from './PlaceCard';
import { Empty, ErrorState, Skeletons } from './States';

const RADIUS = 20000;

export default function RoadsideHelp() {
  const { hydrated, device, center, locationStatus } = useApp();
  const locate = useLocate();
  const categories = useCategories();
  const [need, setNeed] = useState(null);
  const origin = device ?? center;

  useEffect(() => {
    if (hydrated && !device && locationStatus === 'idle') locate();
  }, [hydrated, device, locationStatus, locate]);

  const helpers = useQuery({
    queryKey: ['roadside', origin, need],
    enabled: hydrated && Boolean(origin),
    // Availability changes during the day, so keep it fresh.
    refetchInterval: 60_000,
    queryFn: ({ signal }) =>
      api.get('/roadside', { lat: origin.latitude, lng: origin.longitude, radius: RADIUS, need }, signal),
  });

  // Unconfirmed places from map data, so the page is useful where few shops have registered.
  const fromMap = useQueries({
    queries: mapCategoriesFor(need).map((category) => ({
      queryKey: ['roadside-map', origin, category],
      enabled: hydrated && Boolean(origin),
      queryFn: ({ signal }) =>
        api.get('/places/nearby', { lat: origin.latitude, lng: origin.longitude, radius: RADIUS, category }, signal),
    })),
  });
  const mapPlaces = fromMap
    .flatMap((query) => query.data?.items ?? [])
    // Registered shops are already listed above when they are available.
    .filter((place) => place.source !== 'local')
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, 20);
  const mapLoading = fromMap.some((query) => query.isFetching);
  const mapError = fromMap.find((query) => query.isError);
  const mapWarning = fromMap.find((query) => query.data?.warning)?.data.warning;

  return (
    <div className="page">
      <h1>Roadside help</h1>
      <p>Stuck on the road? These helpers are marked available now. Agree the price on the phone before you go.</p>
      <LocationNotice />
      <div className="chips wrap" role="group" aria-label="What happened?">
        {ROADSIDE_SERVICES.map((s) => (
          <button
            key={s.value}
            type="button"
            className={`chip${need === s.value ? ' selected' : ''}`}
            aria-pressed={need === s.value}
            onClick={() => setNeed(need === s.value ? null : s.value)}
          >
            {s.label}
          </button>
        ))}
      </div>

      {origin && helpers.isPending && <Skeletons />}
      {helpers.isError && <ErrorState error={helpers.error} onRetry={helpers.refetch} />}
      {helpers.data && !helpers.data.length && (
        <Empty title="No helper is available nearby">
          <p>Try the shops from map data below. Call first: we cannot confirm they are open.</p>
        </Empty>
      )}
      {helpers.data?.map((h) => (
        <article key={h.ref} className="card helper">
          <h2>
            <Link href={placeHref(h.ref)}>{h.name}</Link>
          </h2>
          <p className="helper-meta">
            {formatDistance(h.distanceMeters)}
            {h.address && ` · ${h.address}`}
          </p>
          <p className="helper-meta">
            {h.verified ? (
              <span className="badge good">
                <BadgeCheck size={13} aria-hidden="true" /> Verified
              </span>
            ) : (
              <span className="badge">Not verified</span>
            )}
            {h.comesToYou && (
              <span className="badge good">
                <Truck size={13} aria-hidden="true" /> Comes to you
              </span>
            )}
            <span>{h.services.map(serviceLabel).join(', ')}</span>
          </p>
          {h.rate && <p>Approximate rate: {h.rate}</p>}
          <div className="helper-actions">
            {h.whatsapp ? (
              <>
                <a className="button primary" href={whatsappChat(h.whatsapp)} target="_blank" rel="noreferrer">
                  <Phone size={16} aria-hidden="true" /> Call on WhatsApp
                </a>
                <a
                  className="button"
                  href={whatsappHref(h.whatsapp, need, device, window.location.origin)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <MessageCircle size={16} aria-hidden="true" /> {device ? 'Send my location' : 'Send message'}
                </a>
              </>
            ) : (
              h.phone && (
                <a className="button primary" href={`tel:${h.phone.replace(/[^\d+]/g, '')}`}>
                  <Phone size={16} aria-hidden="true" /> Call
                </a>
              )
            )}
            <Link className="button" href={`/directions?ref=${encodeURIComponent(h.ref)}`}>
              <Navigation size={16} aria-hidden="true" /> Directions
            </Link>
          </div>
          {h.whatsapp && (
            <p className="helper-meta">
              WhatsApp opens the chat: tap the phone icon there to call.
              {h.phone && <a href={`tel:${h.phone.replace(/[^\d+]/g, '')}`}>Normal phone call</a>}
            </p>
          )}
        </article>
      ))}

      <h2>Nearby places from map data</h2>
      <p className="helper-meta">Not registered with us: we cannot confirm they are open or what they charge.</p>
      {mapWarning && <p className="notice warning">{mapWarning}</p>}
      {mapPlaces.map((place) => (
        <PlaceCard
          key={place.ref}
          place={place}
          category={categories.data?.find((c) => c.slug === place.categorySlug)}
        />
      ))}
      {mapLoading && <Skeletons />}
      {mapError && !mapLoading && (
        <ErrorState error={mapError.error} onRetry={() => fromMap.forEach((query) => query.refetch())} />
      )}
      {origin && !mapLoading && !mapError && !mapWarning && !mapPlaces.length && (
        <p>The map data has nothing like this within {RADIUS / 1000} km.</p>
      )}
      <p>
        Run a shop? <Link href="/add-shop">Add it free</Link> · <Link href="/my-shop">My shop</Link>
      </p>
    </div>
  );
}
