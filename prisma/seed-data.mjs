// icon: a lucide icon name used by the website. osmTags: OpenStreetMap key=value filters.
const c = (slug, name, icon, color, osmTags, keywords) => ({ slug, name, icon, color, osmTags, keywords });

export const categories = [
  c('petrol-pumps', 'Petrol Pumps', 'fuel', '#e8590c', ['amenity=fuel'], ['petrol pump', 'gas station', 'fuel station', 'petrol', 'filling station']),
  c('restaurants', 'Restaurants', 'utensils', '#c92a2a', ['amenity=restaurant', 'amenity=fast_food'], ['restaurant', 'food', 'dinner', 'fast food']),
  c('hotels', 'Hotels', 'bed', '#5f3dc4', ['tourism=hotel', 'tourism=guest_house', 'tourism=motel', 'tourism=hostel'], ['hotel', 'guest house', 'hostel', 'motel', 'stay']),
  c('cafes', 'Cafes', 'coffee', '#8d5524', ['amenity=cafe'], ['cafe', 'coffee', 'coffee shop', 'tea']),
  c('sweets', 'Sweets & Bakeries', 'cake', '#d6336c', ['shop=confectionery', 'shop=bakery', 'shop=pastry'], ['sweets', 'sweet shop', 'sweets shop', 'mithai', 'bakery']),
  c('tyre-shops', 'Tyre Puncture Shops', 'circle-dot', '#343a40', ['shop=tyres'], ['tyre puncture', 'tyre shop', 'tire shop', 'puncture', 'tyre', 'tire']),
  c('mechanics', 'Mechanics', 'wrench', '#495057', ['shop=car_repair', 'shop=motorcycle_repair'], ['mechanic', 'car repair', 'workshop', 'garage', 'bike repair']),
  c('hospitals', 'Hospitals', 'hospital', '#e03131', ['amenity=hospital', 'amenity=clinic'], ['hospital', 'clinic', 'emergency', 'doctor']),
  c('pharmacies', 'Pharmacies', 'pill', '#2b8a3e', ['amenity=pharmacy'], ['pharmacy', 'chemist', 'medical store', 'drug store', 'medicine']),
  c('atms', 'ATMs', 'banknote', '#087f5b', ['amenity=atm'], ['atm', 'cash machine', 'cash point']),
  c('banks', 'Banks', 'landmark', '#1864ab', ['amenity=bank'], ['bank']),
  c('malls', 'Shopping Malls', 'shopping-bag', '#a61e4d', ['shop=mall', 'shop=department_store'], ['shopping mall', 'mall', 'shopping center', 'department store']),
  c('grocery', 'Grocery Stores', 'shopping-basket', '#5c940d', ['shop=convenience', 'shop=greengrocer', 'shop=general'], ['grocery', 'grocery store', 'kiryana', 'convenience store']),
  c('supermarkets', 'Supermarkets', 'shopping-cart', '#2f9e44', ['shop=supermarket'], ['supermarket', 'hypermarket']),
  c('mosques', 'Mosques', 'moon-star', '#0b7285', ['amenity=place_of_worship&religion=muslim'], ['mosque', 'masjid', 'prayer']),
  c('parking', 'Parking', 'square-parking', '#1971c2', ['amenity=parking'], ['parking', 'car park', 'parking area']),
  c('car-wash', 'Car Wash', 'droplets', '#1098ad', ['amenity=car_wash'], ['car wash', 'service station wash']),
  c('ev-charging', 'EV Charging', 'plug-zap', '#37b24d', ['amenity=charging_station'], ['ev charging', 'charging station', 'electric vehicle', 'ev charger']),
  c('bus-stations', 'Bus Stations', 'bus', '#f08c00', ['amenity=bus_station'], ['bus station', 'bus stop', 'bus terminal', 'bus']),
  c('railway-stations', 'Railway Stations', 'train-front', '#862e9c', ['railway=station'], ['railway station', 'train station', 'train', 'railway']),
  c('airports', 'Airports', 'plane', '#364fc7', ['aeroway=aerodrome', 'aeroway=terminal'], ['airport', 'flights']),
  c('other-services', 'Other Services', 'map-pin', '#5c677d', ['amenity=post_office', 'amenity=police', 'amenity=fire_station', 'amenity=toilets', 'shop=laundry', 'shop=hairdresser'], ['post office', 'police', 'toilet', 'laundry', 'barber', 'salon', 'fire station']),
];

export const config = [
  { key: 'support_email', value: '', description: 'Contact address shown on the About page.' },
  { key: 'announcement', value: '', description: 'Short banner shown on the home page. Leave empty to hide.' },
];

const sample = (name, category, latitude, longitude) => ({
  name: `[Sample] ${name}`,
  description: 'Test listing created by the seed script. Not a real business.',
  category,
  latitude,
  longitude,
});

export const sampleBusinesses = [
  sample('Fuel Point', 'petrol-pumps', 31.5222, 74.3601),
  sample('Corner Restaurant', 'restaurants', 31.5167, 74.3523),
  sample('Garden Hotel', 'hotels', 31.5251, 74.3487),
  {
    ...sample('Tyre Fix', 'tyre-shops', 31.5189, 74.3615),
    roadsideServices: ['puncture', 'battery'],
    roadsideAvailable: true,
    comesToYou: true,
    roadsideRate: 'Sample rate, not a real price',
  },
];
