/** Maps Overture Maps place records onto the application's categories. */

// Checked against the record's specific category first, then its broader group.
const CATEGORIES = {
  'petrol-pumps': ['gas_station'],
  sweets: ['bakery', 'dessert_shop', 'candy_store'],
  restaurants: ['restaurant', 'fast_food_restaurant', 'casual_eatery'],
  hotels: ['hotel', 'motel', 'resort', 'lodging', 'hostel'],
  cafes: ['cafe', 'coffee_shop'],
  'tyre-shops': ['tire_dealer_and_repair'],
  mechanics: ['automotive_repair', 'motorcycle_repair', 'oil_change_station'],
  'car-wash': ['car_wash'],
  hospitals: ['hospital', 'doctors_office', 'family_practice', 'primary_care_or_general_clinic', 'pediatric_clinic', 'dental_clinic'],
  pharmacies: ['pharmacy', 'pharmacy_and_drug_store'],
  atms: ['atm'],
  banks: ['bank', 'bank_or_credit_union'],
  malls: ['shopping_mall', 'department_store'],
  grocery: ['grocery_store', 'convenience_store'],
  supermarkets: ['supermarket'],
  mosques: ['mosque', 'muslim_place_of_worship'],
  parking: ['parking'],
  'ev-charging': ['ev_charging_station'],
  'bus-stations': ['bus_station'],
  'railway-stations': ['train_station'],
  airports: ['airport'],
  'other-services': ['post_office', 'police_station', 'fire_station', 'laundry_service', 'dry_cleaning', 'barber', 'hair_salon', 'beauty_salon'],
};

const BY_VALUE = new Map(Object.entries(CATEGORIES).flatMap(([slug, values]) => values.map((v) => [v, slug])));

export function overtureCategory(category, group) {
  return (
    BY_VALUE.get(category) ??
    (category?.endsWith('_restaurant') ? 'restaurants' : null) ??
    BY_VALUE.get(group) ??
    null
  );
}

// Below this, the record is more often wrong than right.
const MIN_CONFIDENCE = 0.3;

const clean = (value, max = 200) => value?.replace(/\s+/g, ' ').trim().slice(0, max) || null;

/** One downloaded record as a database row, or null when it should not be shown. */
export function toOpenPlace(record) {
  const name = clean(record.name);
  if (!record.id || !name || record.status?.includes('closed')) return null;
  if ((record.confidence ?? 0) < MIN_CONFIDENCE) return null;
  if (!Number.isFinite(record.latitude) || !Number.isFinite(record.longitude)) return null;
  const website = clean(record.website, 500);
  return {
    id: record.id,
    name,
    category_slug: overtureCategory(record.category, record.group),
    latitude: record.latitude,
    longitude: record.longitude,
    address: clean(record.address, 300),
    city: clean(record.city),
    country: record.country,
    postal_code: clean(record.postcode, 20),
    phone: clean(record.phone, 40),
    website: /^https?:\/\//i.test(website ?? '') ? website : null,
  };
}
