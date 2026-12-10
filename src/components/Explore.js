'use client';

import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronUp, LifeBuoy, List, LocateFixed, Map as MapIcon, MapPinned, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { useDispatch } from 'react-redux';
import { api, request } from '@/client/api';
import { useApp, useCategories, useLocate } from '@/client/hooks';
import { actions } from '@/client/store';
import { SEARCH_RADIUS_KM } from '@/lib/constants';
import { distanceMeters } from '@/lib/geo';
import Filters, { useFilterQuery } from './Filters';
import CategoryIcon from './Icon';
import LocationNotice from './LocationNotice';
import Map from './Map';
import PlaceCard from './PlaceCard';
import { Empty, ErrorState, Skeletons } from './States';

export default function Explore({ categorySlug = null }) {
  const router = useRouter();
  const params = useSearchParams();
  const dispatch = useDispatch();
  const locate = useLocate();
  const { hydrated, device, center, label, filters, view, locationStatus } = useApp();
  const categories = useCategories();
  const filterParams = useFilterQuery();
  const [activeRef, setActiveRef] = useState(null);
  const [expanded, setExpanded] = useState(false);

  // "View on map" links carry the point to focus.
  const focusLat = Number(params.get('lat') ?? NaN);
  const focusLng = Number(params.get('lng') ?? NaN);
  const focused = Number.isFinite(focusLat) && Number.isFinite(focusLng);

  useEffect(() => {
    if (focused) dispatch(actions.movedTo({ center: { latitude: focusLat, longitude: focusLng } }));
  }, [dispatch, focused, focusLat, focusLng]);

  // Ask for location on arrival, unless the visitor already chose a place to explore.
  useEffect(() => {
    if (hydrated && !focused && !label && locationStatus === 'idle') locate();
  }, [hydrated, focused, label, locationStatus, locate]);

  const results = useInfiniteQuery({
    queryKey: ['nearby', center, categorySlug, filterParams],
    enabled: hydrated && Boolean(center),
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      request('/places/nearby', {
        signal,
        query: {
          lat: center.latitude,
          lng: center.longitude,
          category: categorySlug,
          page: pageParam,
          pageSize: 30,
          ...filterParams,
        },
      }),
    getNextPageParam: (last) => (last.data.meta.hasMore ? last.data.meta.page + 1 : undefined),
  });

  const config = useQuery({ queryKey: ['public-config'], queryFn: () => api.get('/config'), staleTime: 300_000 });

  const places = useMemo(() => results.data?.pages.flatMap((p) => p.data.items) ?? [], [results.data]);
  const first = results.data?.pages[0].data;
  const bySlug = useMemo(
    () => new globalThis.Map((categories.data ?? []).map((c) => [c.slug, c])),
    [categories.data],
  );
  const current = bySlug.get(categorySlug);
  const widerKm = SEARCH_RADIUS_KM.find((km) => km * 1000 > filters.radius);
  const awayFromDevice = device && center && distanceMeters(device, center) > 100;

  function onMoved(next) {
    // Ignore small nudges so panning does not fire a request each time.
    if (center && distanceMeters(center, next) < Math.max(250, filters.radius * 0.15)) return;
    dispatch(actions.movedTo({ center: next, label: 'the map area' }));
  }

  function submit(event) {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get('q').trim();
    if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <div className={`explore view-${view}${expanded ? ' expanded' : ''}`}>
      <section className="panel" aria-label="Nearby results">
        <button type="button" className="sheet-handle" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
          {expanded ? <ChevronDown aria-hidden="true" /> : <ChevronUp aria-hidden="true" />}
          <span>{expanded ? 'Show more map' : 'Show more results'}</span>
        </button>
        <div className="panel-head">
          <form className="searchbar" onSubmit={submit} role="search">
            <Search size={18} aria-hidden="true" />
            <input name="q" aria-label="Search" placeholder="Search places, services or locations..." maxLength={120} />
          </form>
          {config.data?.announcement && <p className="notice">{config.data.announcement}</p>}
          <p className="location-line">
            <MapPinned size={15} aria-hidden="true" />
            {center
              ? `Showing results around ${label ?? (device && !awayFromDevice ? 'your location' : 'the selected area')}`
              : 'Location not set'}
          </p>
          <LocationNotice />
          <Link href="/help" className="button block">
            <LifeBuoy size={16} aria-hidden="true" /> Stuck on the road? Get help
          </Link>
          <nav className="chips" aria-label="Categories">
            <Link href="/" className={`chip${categorySlug ? '' : ' selected'}`}>
              All
            </Link>
            {categories.data?.map((c) => (
              <Link
                key={c.slug}
                href={`/category/${c.slug}`}
                className={`chip${c.slug === categorySlug ? ' selected' : ''}`}
              >
                <CategoryIcon name={c.icon} size={15} /> {c.name}
              </Link>
            ))}
          </nav>
          <Filters />
        </div>
        <div className="results">
          <h1 className="results-title">
            {current?.name ?? 'Nearby places'}
            {results.data && <small> {first.meta.total} found</small>}
          </h1>
          {first?.warning && <p className="notice warning">{first.warning}</p>}
          {!center && locationStatus !== 'locating' && (
            <Empty title="Where should we look?">
              <p>Share your location, or search for a city such as “hotel in Lahore”.</p>
            </Empty>
          )}
          {center && results.isPending && <Skeletons />}
          {results.isError && <ErrorState error={results.error} onRetry={results.refetch} />}
          {results.data && !places.length && (
            <Empty title="No places found">
              <p>Nothing of this kind within {filters.radius / 1000} km.</p>
              {widerKm && (
                <button type="button" className="button primary" onClick={() => dispatch(actions.setFilters({ radius: widerKm * 1000 }))}>
                  Search within {widerKm} km
                </button>
              )}
            </Empty>
          )}
          {places.map((place) => (
            <PlaceCard
              key={place.ref}
              place={place}
              category={bySlug.get(place.categorySlug)}
              active={place.ref === activeRef}
              onHover={setActiveRef}
            />
          ))}
          {results.hasNextPage && (
            <button type="button" className="button block" onClick={() => results.fetchNextPage()} disabled={results.isFetchingNextPage}>
              {results.isFetchingNextPage ? 'Loading…' : 'Show more'}
            </button>
          )}
          {first?.attribution && <p className="attribution">Place data {first.attribution}</p>}
        </div>
      </section>

      <div className="map-area">
        <Map
          center={center}
          device={device}
          places={places}
          categories={categories.data}
          activeRef={activeRef}
          onMoved={onMoved}
        />
        {center && results.data && (
          <p className="map-hint" role="status">
            {places.length
              ? 'Tap a pin for details · Drag the map to search another area'
              : 'No places to pin here. Widen the distance or drag the map.'}
          </p>
        )}
        <button type="button" className="fab" onClick={locate} aria-label="Go to my location">
          <LocateFixed aria-hidden="true" />
        </button>
      </div>

      <button
        type="button"
        className="view-switch button"
        onClick={() => dispatch(actions.setView(view === 'map' ? 'list' : 'map'))}
      >
        {view === 'map' ? <List size={16} aria-hidden="true" /> : <MapIcon size={16} aria-hidden="true" />}
        {view === 'map' ? 'List' : 'Map'}
      </button>
    </div>
  );
}
