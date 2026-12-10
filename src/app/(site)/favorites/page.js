'use client';

import { Heart } from 'lucide-react';
import Link from 'next/link';
import { useCategories, useFavorites, useSession, useToggleFavorite } from '@/client/hooks';
import PlaceCard from '@/components/PlaceCard';
import { Empty, ErrorState, Skeletons } from '@/components/States';

function Saved({ place, category }) {
  const { toggle, pending } = useToggleFavorite(place.ref);
  return (
    <div className="saved">
      <PlaceCard place={place} category={category} />
      <div className="actions">
        <Link className="link" href={`/?lat=${place.coordinates.latitude}&lng=${place.coordinates.longitude}`}>
          Open on map
        </Link>
        <button type="button" className="link" onClick={toggle} disabled={pending}>
          Remove
        </button>
      </div>
    </div>
  );
}

export default function FavoritesPage() {
  const { user, loading } = useSession();
  const favorites = useFavorites();
  const categories = useCategories();

  return (
    <div className="page">
      <h1>Saved places</h1>
      {loading && <Skeletons />}
      {!loading && !user && (
        <Empty title="Sign in to save places" icon={Heart}>
          <Link className="button primary" href="/login?next=/favorites">
            Sign in
          </Link>
        </Empty>
      )}
      {user && favorites.isPending && <Skeletons />}
      {favorites.isError && <ErrorState error={favorites.error} onRetry={favorites.refetch} />}
      {user && favorites.data?.length === 0 && (
        <Empty title="Nothing saved yet" icon={Heart}>
          <p>Tap Save on a place to keep it here.</p>
        </Empty>
      )}
      {user &&
        favorites.data?.map((f) => (
          <Saved key={f.id} place={f.place} category={categories.data?.find((c) => c.slug === f.place.categorySlug)} />
        ))}
    </div>
  );
}
