import { Star } from 'lucide-react';
import Link from 'next/link';
import { formatDistance } from '@/lib/geo';
import CategoryIcon from './Icon';

export const placeHref = (ref) => `/place?ref=${encodeURIComponent(ref)}`;

export function OpenBadge({ openNow }) {
  if (openNow === null || openNow === undefined) return null;
  return <span className={`badge ${openNow ? 'good' : 'bad'}`}>{openNow ? 'Open' : 'Closed'}</span>;
}

export default function PlaceCard({ place, category, active, onHover }) {
  return (
    <Link
      href={placeHref(place.ref)}
      className={`card place-card${active ? ' active' : ''}`}
      onMouseEnter={() => onHover?.(place.ref)}
      onFocus={() => onHover?.(place.ref)}
    >
      <span className="avatar" style={{ background: category?.color }}>
        <CategoryIcon name={category?.icon} size={20} />
      </span>
      <span className="grow">
        <strong>{place.name}</strong>
        <span className="muted">
          {[category?.name, place.address.formatted].filter(Boolean).join(' · ')}
        </span>
        <span className="meta">
          {place.distanceMeters !== null && <span>{formatDistance(place.distanceMeters)}</span>}
          {place.rating !== null && (
            <span className="rating">
              <Star size={13} aria-hidden="true" /> {place.rating.toFixed(1)} ({place.ratingCount})
            </span>
          )}
          {place.priceLevel && <span>{'$'.repeat(place.priceLevel)}</span>}
          <OpenBadge openNow={place.openNow} />
          {place.featured && <span className="badge">Featured</span>}
        </span>
      </span>
    </Link>
  );
}
