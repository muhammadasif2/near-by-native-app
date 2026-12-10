'use client';

import { useQuery } from '@tanstack/react-query';
import { useDispatch } from 'react-redux';
import { api } from '@/client/api';
import { useApp } from '@/client/hooks';
import { actions } from '@/client/store';
import { SEARCH_RADIUS_KM } from '@/lib/constants';

/** Filters that the place data cannot answer would hide every result, so they are left out. */
export function useFilterQuery() {
  const { filters } = useApp();
  const config = useQuery({ queryKey: ['public-config'], queryFn: () => api.get('/config'), staleTime: 300_000 });
  if (!config.data?.richFilters) return { radius: filters.radius, sort: 'distance' };
  return {
    radius: filters.radius,
    sort: filters.sort,
    minRating: filters.minRating || undefined,
    maxPrice: filters.maxPrice || undefined,
    openNow: filters.openNow || undefined,
  };
}

export default function Filters() {
  const { filters } = useApp();
  const config = useQuery({ queryKey: ['public-config'], queryFn: () => api.get('/config'), staleTime: 300_000 });
  const rich = config.data?.richFilters;
  const dispatch = useDispatch();
  const set = (key, value) => dispatch(actions.setFilters({ [key]: value }));
  const number = (key) => (event) => set(key, Number(event.target.value));

  return (
    <div className="filters" role="group" aria-label="Filters and sorting">
      <select aria-label="Distance" value={filters.radius} onChange={number('radius')}>
        {SEARCH_RADIUS_KM.map((km) => (
          <option key={km} value={km * 1000}>
            Within {km} km
          </option>
        ))}
      </select>
      {rich && (
        <>
          <select aria-label="Sort by" value={filters.sort} onChange={(e) => set('sort', e.target.value)}>
            <option value="distance">Nearest first</option>
            <option value="rating">Highest rated</option>
            <option value="popularity">Most reviewed</option>
          </select>
          <select aria-label="Minimum rating" value={filters.minRating} onChange={number('minRating')}>
            <option value={0}>Any rating</option>
            <option value={3}>3★ and up</option>
            <option value={4}>4★ and up</option>
          </select>
          <select aria-label="Maximum price" value={filters.maxPrice} onChange={number('maxPrice')}>
            <option value={0}>Any price</option>
            <option value={1}>$</option>
            <option value={2}>Up to $$</option>
            <option value={3}>Up to $$$</option>
          </select>
          <label className="chip">
            <input type="checkbox" checked={filters.openNow} onChange={(e) => set('openNow', e.target.checked)} />
            Open now
          </label>
        </>
      )}
    </div>
  );
}
