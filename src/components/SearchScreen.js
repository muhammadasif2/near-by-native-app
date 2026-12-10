'use client';

import { useMutation, useQuery } from '@tanstack/react-query';
import { MapPin, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { api } from '@/client/api';
import { useApp, useCategories, useDebounced, useSession } from '@/client/hooks';
import { actions } from '@/client/store';
import { useFilterQuery } from './Filters';
import Filters from './Filters';
import LocationNotice from './LocationNotice';
import PlaceCard, { placeHref } from './PlaceCard';
import { Empty, ErrorState, Skeletons } from './States';

export default function SearchScreen() {
  const router = useRouter();
  const q = useSearchParams().get('q') ?? '';
  const { hydrated, center } = useApp();
  const filterParams = useFilterQuery();
  const { user } = useSession();
  const dispatch = useDispatch();
  const categories = useCategories();
  const [input, setInput] = useState(q);
  const [shownFor, setShownFor] = useState(q);
  // Follow back/forward navigation without an effect.
  if (q !== shownFor) {
    setShownFor(q);
    setInput(q);
  }
  const term = useDebounced(input.trim(), 300);
  const typing = term !== q;

  const position = { lat: center?.latitude, lng: center?.longitude };
  const suggestions = useQuery({
    queryKey: ['suggest', term, center],
    queryFn: ({ signal }) => api.get('/search/suggest', { q: term, ...position }, signal),
    enabled: typing && term.length >= 2,
  });
  const results = useQuery({
    queryKey: ['search', q, center, filterParams],
    queryFn: ({ signal }) => api.get('/search', { q, ...position, ...filterParams, pageSize: 50 }, signal),
    enabled: hydrated && q.length > 0,
  });
  const history = useQuery({
    queryKey: ['search-history'],
    queryFn: () => api.get('/users/me/search-history'),
    enabled: Boolean(user) && !q,
  });
  const locations = useMutation({ mutationFn: (text) => api.get('/locations/geocode', { q: text }) });

  const go = (text) => {
    locations.reset();
    router.push(`/search?q=${encodeURIComponent(text)}`);
  };

  function submit(event) {
    event.preventDefault();
    if (input.trim()) go(input.trim());
  }

  function chooseLocation(match) {
    dispatch(actions.movedTo({ center: match.coordinates, label: match.label.split(',')[0] }));
    router.push('/');
  }

  const bySlug = new Map((categories.data ?? []).map((c) => [c.slug, c]));
  const data = results.data;

  return (
    <div className="page">
      <form className="searchbar" onSubmit={submit} role="search">
        <Search size={18} aria-hidden="true" />
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          aria-label="Search"
          placeholder="Search places, services or locations..."
          maxLength={120}
          autoFocus
        />
        <button type="submit" className="button small">
          Search
        </button>
      </form>

      {typing && suggestions.data?.length > 0 && (
        <ul className="suggestions" aria-label="Suggestions">
          {suggestions.data.map((s) => (
            <li key={s.ref ?? s.categorySlug}>
              <Link href={s.type === 'place' ? placeHref(s.ref) : `/category/${s.categorySlug}`}>
                {s.label} <span className="muted">{s.type}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {input.trim().length >= 2 && (
        <button type="button" className="link" onClick={() => locations.mutate(input.trim())}>
          <MapPin size={14} aria-hidden="true" /> Find “{input.trim()}” as a city, area or address
        </button>
      )}
      {locations.isPending && <p className="muted">Searching locations…</p>}
      {locations.isError && <p className="notice warning">{locations.error.message}</p>}
      {locations.data && !locations.data.length && <p className="muted">No matching location.</p>}
      {locations.data?.map((match) => (
        <button type="button" key={match.label} className="card as-button" onClick={() => chooseLocation(match)}>
          <MapPin size={18} aria-hidden="true" />
          <span>{match.label}</span>
        </button>
      ))}

      {!q && (
        <>
          <h2>Try</h2>
          <div className="chips wrap">
            {['Petrol pump near me', 'Best restaurant nearby', 'Tyre puncture shop', 'Hotel in Lahore'].map((s) => (
              <button type="button" key={s} className="chip" onClick={() => go(s)}>
                {s}
              </button>
            ))}
          </div>
          {history.data?.length > 0 && (
            <>
              <h2>Recent</h2>
              <div className="chips wrap">
                {history.data.map((s) => (
                  <button type="button" key={s} className="chip" onClick={() => go(s)}>
                    {s}
                  </button>
                ))}
              </div>
            </>
          )}
        </>
      )}

      {q && (
        <>
          <LocationNotice />
          <Filters />
          <h1 className="results-title">
            Results for “{q}”
            {data && <small> {data.meta.total} found</small>}
          </h1>
          {data?.interpreted.locationLabel && <p className="muted">Near {data.interpreted.locationLabel}</p>}
          {data?.warning && <p className="notice warning">{data.warning}</p>}
          {results.isLoading && <Skeletons />}
          {results.isError && <ErrorState error={results.error} onRetry={results.refetch} />}
          {data && !data.items.length && data.interpreted.origin && (
            <Empty title="No matches">
              <p>Try a wider distance or different words.</p>
            </Empty>
          )}
          {data?.items.map((place) => (
            <PlaceCard key={place.ref} place={place} category={bySlug.get(place.categorySlug)} />
          ))}
          {data?.attribution && <p className="attribution">Place data {data.attribution}</p>}
        </>
      )}
    </div>
  );
}
