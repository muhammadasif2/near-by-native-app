import { distanceMeters } from './geo.js';

const DUPLICATE_RADIUS_METERS = 75;

const nameKey = (name) =>
  name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\p{L}\p{N}]/gu, '');

export function isSamePlace(a, b) {
  // Distance is the cheap test, and rules out almost every pair.
  if (distanceMeters(a.coordinates, b.coordinates) > DUPLICATE_RADIUS_METERS) return false;
  const first = nameKey(a.name);
  const second = nameKey(b.name);
  if (!first || !second) return false;
  const similar =
    first === second ||
    (Math.min(first.length, second.length) >= 5 &&
      (first.includes(second) || second.includes(first)));
  return similar;
}

/** Keeps the first of each duplicate, so pass application records first. */
export function dedupePlaces(places) {
  const kept = [];
  const refs = new Set();
  for (const place of places) {
    if (refs.has(place.ref) || kept.some((other) => isSamePlace(other, place))) continue;
    refs.add(place.ref);
    kept.push(place);
  }
  return kept;
}

const byDistance = (a, b) => (a.distanceMeters ?? Infinity) - (b.distanceMeters ?? Infinity);

export function sortPlaces(places, sort) {
  const compare = {
    distance: byDistance,
    rating: (a, b) => (b.rating ?? -1) - (a.rating ?? -1) || byDistance(a, b),
    popularity: (a, b) => b.ratingCount - a.ratingCount || byDistance(a, b),
  }[sort];
  return [...places].sort(compare ?? byDistance);
}

/** Missing data never satisfies a filter: unknown is not "open" or "highly rated". */
export function filterPlaces(places, { minRating, openNow, maxPrice }) {
  return places.filter(
    (place) =>
      (!minRating || (place.rating ?? 0) >= minRating) &&
      (!openNow || place.openNow === true) &&
      (!maxPrice || (place.priceLevel !== null && place.priceLevel <= maxPrice)),
  );
}
