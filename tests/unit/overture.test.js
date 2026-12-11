import { describe, expect, it } from 'vitest';
import { overtureCategory, toOpenPlace } from '../../src/lib/overture.js';

const record = { id: 'a'.repeat(36), name: ' Gup  Shup ', latitude: 31.3, longitude: 74.1, confidence: 0.8, country: 'PK' };

describe('Overture records', () => {
  it('maps categories, preferring the specific one', () => {
    expect(overtureCategory('bakery', 'casual_eatery')).toBe('sweets');
    expect(overtureCategory('pakistani_restaurant', 'restaurant')).toBe('restaurants');
    expect(overtureCategory(undefined, 'bank_or_credit_union')).toBe('banks');
    expect(overtureCategory('real_estate_agent', 'real_estate_service')).toBeNull();
  });

  it('tidies a usable record and drops closed or doubtful ones', () => {
    expect(toOpenPlace({ ...record, website: 'javascript:alert(1)' })).toMatchObject({ name: 'Gup Shup', website: null });
    expect(toOpenPlace({ ...record, confidence: 0.1 })).toBeNull();
    expect(toOpenPlace({ ...record, status: 'permanently_closed' })).toBeNull();
    expect(toOpenPlace({ ...record, name: '  ' })).toBeNull();
  });
});
