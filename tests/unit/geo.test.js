import { describe, expect, it } from 'vitest';
import { distanceMeters, formatDistance, formatDuration, isValidCoordinates } from '@/lib/geo';
import { isOpenNow } from '@/lib/hours';
import { dedupePlaces, filterPlaces, sortPlaces } from '@/lib/places';

const place = (ref, name, latitude, extra = {}) => ({
  ref,
  name,
  coordinates: { latitude, longitude: 74.35 },
  distanceMeters: 0,
  rating: null,
  ratingCount: 0,
  priceLevel: null,
  openNow: null,
  ...extra,
});

describe('geography', () => {
  it('measures great-circle distance from coordinates', () => {
    const meters = distanceMeters({ latitude: 31.5204, longitude: 74.3587 }, { latitude: 33.6844, longitude: 73.0479 });
    expect(meters / 1000).toBeGreaterThan(260);
    expect(meters / 1000).toBeLessThan(280);
  });

  it('rejects invalid coordinates', () => {
    expect(isValidCoordinates({ latitude: 91, longitude: 0 })).toBe(false);
    expect(isValidCoordinates({ latitude: 0, longitude: Number.NaN })).toBe(false);
    expect(isValidCoordinates({ latitude: -33.9, longitude: 151.2 })).toBe(true);
  });

  it('formats distance and duration', () => {
    expect(formatDistance(640.4)).toBe('640 m');
    expect(formatDistance(2345)).toBe('2.3 km');
    expect(formatDuration(5400)).toBe('1 h 30 min');
  });
});

describe('opening hours', () => {
  const monday = new Date('2026-12-07T23:30:00Z');

  it('handles periods that run past midnight', () => {
    const hours = [{ dayOfWeek: 1, opensAt: 18 * 60, closesAt: 2 * 60 }];
    expect(isOpenNow(hours, 'UTC', monday)).toBe(true);
    expect(isOpenNow(hours, 'UTC', new Date('2026-12-08T01:00:00Z'))).toBe(true);
    expect(isOpenNow(hours, 'UTC', new Date('2026-12-08T03:00:00Z'))).toBe(false);
  });

  it('uses the business timezone', () => {
    const hours = [{ dayOfWeek: 2, opensAt: 4 * 60, closesAt: 6 * 60 }];
    expect(isOpenNow(hours, 'Asia/Karachi', monday)).toBe(true); // Tuesday 04:30 there
  });

  it('is unknown without data', () => {
    expect(isOpenNow([], 'UTC')).toBeNull();
    expect(isOpenNow([{ dayOfWeek: 1, opensAt: 0, closesAt: 60 }], 'Not/AZone')).toBeNull();
  });
});

describe('merging results', () => {
  it('drops duplicates, keeping the first (application) record', () => {
    const result = dedupePlaces([
      place('local:1', 'Shell Station', 31.52),
      place('osm:node/2', 'Shell', 31.5201),
      place('osm:node/3', 'Shell', 31.53),
      place('osm:node/3', 'Shell', 31.53),
    ]);
    expect(result.map((p) => p.ref)).toEqual(['local:1', 'osm:node/3']);
  });

  it('sorts by distance, and by rating with unrated last', () => {
    const list = [
      place('a', 'A', 0, { distanceMeters: 900, rating: 5, ratingCount: 1 }),
      place('b', 'B', 0, { distanceMeters: 100 }),
      place('c', 'C', 0, { distanceMeters: 500, rating: 3, ratingCount: 9 }),
    ];
    expect(sortPlaces(list, 'distance').map((p) => p.ref)).toEqual(['b', 'c', 'a']);
    expect(sortPlaces(list, 'rating').map((p) => p.ref)).toEqual(['a', 'c', 'b']);
    expect(sortPlaces(list, 'popularity').map((p) => p.ref)).toEqual(['c', 'a', 'b']);
  });

  it('never treats missing data as a match', () => {
    const list = [place('a', 'A', 0), place('b', 'B', 0, { openNow: true, rating: 4.5, priceLevel: 1 })];
    expect(filterPlaces(list, { openNow: true }).map((p) => p.ref)).toEqual(['b']);
    expect(filterPlaces(list, { minRating: 4 }).map((p) => p.ref)).toEqual(['b']);
    expect(filterPlaces(list, { maxPrice: 2 }).map((p) => p.ref)).toEqual(['b']);
  });
});
