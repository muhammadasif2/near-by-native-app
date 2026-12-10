import { describe, expect, it } from 'vitest';
import { parseSearchQuery } from '@/lib/search-query';
import { categories } from '../../prisma/seed-data.mjs';

const parse = (q) => parseSearchQuery(q, categories);

describe('search phrases', () => {
  it.each([
    ['Petrol pump near me', { categorySlug: 'petrol-pumps', text: null, location: null }],
    ['Best restaurant nearby', { categorySlug: 'restaurants', sort: 'rating', text: null }],
    ['Tyre puncture shop', { categorySlug: 'tyre-shops', text: null }],
    ['Hotel in Lahore', { categorySlug: 'hotels', location: 'lahore', text: null }],
    ['Hospital near my current location', { categorySlug: 'hospitals', location: null, text: null }],
    ['pharmacies open now', { categorySlug: 'pharmacies', openNow: true }],
    ['Shell', { categorySlug: null, text: 'shell' }],
  ])('understands "%s"', (query, expected) => {
    expect(parse(query)).toMatchObject(expected);
  });
});
