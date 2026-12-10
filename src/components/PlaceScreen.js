'use client';

import { useQuery } from '@tanstack/react-query';
import { Clock, Globe, Heart, MapPin, Navigation, Phone, Share2, Star } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/client/api';
import { useApp, useCategories, useToggleFavorite } from '@/client/hooks';
import { DAY_NAMES } from '@/lib/constants';
import { formatDistance } from '@/lib/geo';
import { formatMinutes } from '@/lib/hours';
import Map from './Map';
import { OpenBadge } from './PlaceCard';
import Reviews from './Reviews';
import { Empty, ErrorState, Skeletons } from './States';

export default function PlaceScreen() {
  const ref = useSearchParams().get('ref');
  const { device } = useApp();
  const categories = useCategories();
  const favorite = useToggleFavorite(ref);
  const [shared, setShared] = useState('');

  const place = useQuery({
    queryKey: ['place', ref, device],
    queryFn: () => api.get('/places/details', { ref, lat: device?.latitude, lng: device?.longitude }),
    enabled: Boolean(ref),
  });

  if (!ref) return <Empty title="No place selected" />;
  if (place.isPending) return <div className="page"><Skeletons count={4} /></div>;
  if (place.isError) return <ErrorState error={place.error} onRetry={place.refetch} />;

  const p = place.data;
  const category = categories.data?.find((c) => c.slug === p.categorySlug);
  const { latitude, longitude } = p.coordinates;

  async function share() {
    const data = { title: p.name, text: p.address.formatted ?? p.name, url: window.location.href };
    try {
      if (navigator.share) await navigator.share(data);
      else {
        await navigator.clipboard.writeText(data.url);
        setShared('Link copied.');
      }
    } catch (error) {
      if (error.name !== 'AbortError') setShared('Could not share this place.');
    }
  }

  return (
    <div className="page">
      {p.photos.length > 0 && (
        <div className="photos">
          {p.photos.map((photo, i) => (
            // eslint-disable-next-line @next/next/no-img-element -- listing images may come from any host
            <img key={photo.url} src={photo.url} alt={`${p.name} photo ${i + 1}`} loading="lazy" />
          ))}
        </div>
      )}

      <h1>{p.name}</h1>
      <p className="meta">
        {category && <span>{category.name}</span>}
        {p.distanceMeters !== null && <span>{formatDistance(p.distanceMeters)} away</span>}
        {p.rating !== null ? (
          <span className="rating">
            <Star size={14} aria-hidden="true" /> {p.rating.toFixed(1)} ({p.ratingCount})
          </span>
        ) : (
          <span className="muted">No reviews yet</span>
        )}
        {p.priceLevel && <span>{'$'.repeat(p.priceLevel)}</span>}
        <OpenBadge openNow={p.openNow} />
      </p>

      <div className="actions">
        <Link className="button primary" href={`/directions?ref=${encodeURIComponent(p.ref)}`}>
          <Navigation size={16} aria-hidden="true" /> Directions
        </Link>
        {p.phone && (
          <a className="button" href={`tel:${p.phone.split(';')[0].replace(/[^+\d]/g, '')}`}>
            <Phone size={16} aria-hidden="true" /> Call
          </a>
        )}
        {p.website && /^https?:\/\//i.test(p.website) && (
          <a className="button" href={p.website} target="_blank" rel="noopener noreferrer">
            <Globe size={16} aria-hidden="true" /> Website
          </a>
        )}
        <button type="button" className="button" onClick={favorite.toggle} disabled={favorite.pending} aria-pressed={favorite.saved}>
          <Heart size={16} aria-hidden="true" fill={favorite.saved ? 'currentColor' : 'none'} />
          {favorite.saved ? 'Saved' : 'Save'}
        </button>
        <button type="button" className="button" onClick={share}>
          <Share2 size={16} aria-hidden="true" /> Share
        </button>
        <Link className="button" href={`/?lat=${latitude}&lng=${longitude}`}>
          <MapPin size={16} aria-hidden="true" /> View on map
        </Link>
      </div>
      {shared && <p className="muted" role="status">{shared}</p>}
      {favorite.error && <p className="notice warning">{favorite.error.message}</p>}

      {p.description && <p>{p.description}</p>}

      <dl className="facts card">
        <dt>Address</dt>
        <dd>{p.address.formatted ?? 'Not available'}</dd>
        <dt>Phone</dt>
        <dd>{p.phone ?? 'Not available'}</dd>
        <dt>
          <Clock size={14} aria-hidden="true" /> Opening hours
        </dt>
        <dd>
          {p.hours.map((h) => (
            <div key={`${h.dayOfWeek}-${h.opensAt}`}>
              {DAY_NAMES[h.dayOfWeek]} {formatMinutes(h.opensAt)}–{formatMinutes(h.closesAt)}
            </div>
          ))}
          {p.hoursText.map((line) => (
            <div key={line}>{line}</div>
          ))}
          {!p.hours.length && !p.hoursText.length && 'Not available'}
        </dd>
        <dt>Coordinates</dt>
        <dd>
          {latitude.toFixed(5)}, {longitude.toFixed(5)}
        </dd>
      </dl>

      <div className="mini-map">
        <Map center={p.coordinates} device={device} places={[p]} categories={categories.data} zoom={16} />
      </div>
      {p.attribution && <p className="attribution">Place data {p.attribution}</p>}

      <Reviews placeRef={p.ref} />
    </div>
  );
}
