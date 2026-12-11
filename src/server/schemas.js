import { z } from 'zod';
import { ROADSIDE_VALUES, SHOP_TYPES } from '../lib/roadside.js';
import {
  MAX_RADIUS_METERS,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  REPORT_REASONS,
  SORT_OPTIONS,
  TRAVEL_MODES,
  USER_ROLES,
} from '../lib/constants.js';

const email = z.string().trim().toLowerCase().max(254).pipe(z.email());
const password = z
  .string()
  .min(PASSWORD_MIN_LENGTH, `must be at least ${PASSWORD_MIN_LENGTH} characters`)
  .max(PASSWORD_MAX_LENGTH);
const code = z.string().regex(/^\d{6}$/, 'must be 6 digits');
const text = (min, max) => z.string().trim().min(min).max(max);
const httpsUrl = z.url({ protocol: /^https$/ }).max(500);

// Query values arrive as strings; an empty string must not silently become 0.
const number = (min, max) =>
  z.preprocess((v) => (v === '' || v === null ? undefined : v), z.coerce.number().min(min).max(max));
const latitude = number(-90, 90);
const longitude = number(-180, 180);
const flag = z
  .enum(['true', 'false'])
  .optional()
  .transform((v) => v === 'true');
const ref = z.string().regex(/^(local:[0-9a-f-]{36}|osm:(node|way|relation)\/\d{1,15}|google:[A-Za-z0-9_-]{10,300}|overture:[A-Za-z0-9_-]{10,100})$/, 'is not a valid place');

export const auth = {
  register: z.object({ email, password, displayName: text(2, 60) }),
  login: z.object({ email, password: z.string().min(1).max(PASSWORD_MAX_LENGTH) }),
  forgot: z.object({ email }),
  reset: z.object({ email, code, password }),
  verify: z.object({ code }),
  changePassword: z.object({ currentPassword: z.string().max(PASSWORD_MAX_LENGTH), newPassword: password }),
};

export const profile = z.object({
  displayName: text(2, 60).optional(),
  phone: z.string().regex(/^$|^\+?[0-9 ()-]{6,20}$/, 'is not a valid phone number').optional(),
  avatarUrl: z.union([httpsUrl, z.literal('')]).optional(),
});
export const deleteAccount = z.object({ password: z.string().max(PASSWORD_MAX_LENGTH) });

const filters = {
  radius: number(100, MAX_RADIUS_METERS).optional(),
  minRating: number(1, 5).optional(),
  openNow: flag,
  maxPrice: number(1, 4).optional(),
  sort: z.enum(SORT_OPTIONS).optional(),
  page: number(1, 100).default(1),
  pageSize: number(1, 100).default(20),
};

export const nearby = z.object({ lat: latitude, lng: longitude, category: z.string().max(60).optional(), ...filters });
export const search = z.object({
  q: text(1, 120),
  lat: latitude.optional(),
  lng: longitude.optional(),
  ...filters,
});
export const suggest = z.object({ q: text(1, 120), lat: latitude.optional(), lng: longitude.optional() });
export const placeQuery = z.object({ ref, lat: latitude.optional(), lng: longitude.optional() });
export const geocode = z.object({ q: text(2, 120) });
export const directions = z.object({
  fromLat: latitude,
  fromLng: longitude,
  toLat: latitude,
  toLng: longitude,
  mode: z.enum(TRAVEL_MODES).default('driving'),
});

export const favorite = z.object({ ref });
export const favoriteList = z.object({ lat: latitude.optional(), lng: longitude.optional() });
export const reviewList = z.object({ ref, page: number(1, 100).default(1), pageSize: number(1, 50).default(10) });
const rating = z.number().int().min(1).max(5);
const comment = z.string().trim().max(1000).optional();
export const reviewCreate = z.object({ ref, rating, comment });
export const reviewUpdate = z.object({ rating, comment });
export const reviewReport = z.object({ reason: z.enum(REPORT_REASONS), note: z.string().trim().max(500).optional() });

const paging = {
  page: number(1, 1000).default(1),
  pageSize: number(1, 100).default(20),
  q: z.string().trim().max(100).optional(),
};
export const adminList = z.object(paging);
export const adminReports = z.object({ ...paging, status: z.enum(['OPEN', 'RESOLVED', 'DISMISSED']).default('OPEN') });
export const adminUserUpdate = z.object({ role: z.enum(USER_ROLES).optional(), active: z.boolean().optional() });

const tag = z.string().regex(/^[a-z0-9:_-]+=[a-z0-9_;-]+(&[a-z0-9:_-]+=[a-z0-9_;-]+)*$/i, 'use key=value form');
export const adminCategory = z.object({
  slug: z.string().regex(/^[a-z0-9-]{2,60}$/),
  name: text(2, 60),
  icon: text(1, 40),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  sortOrder: z.number().int().min(0).max(9999).default(0),
  active: z.boolean().default(true),
  keywords: z.array(text(1, 40)).max(30).default([]),
  osmTags: z.array(tag).max(20).default([]),
});

const timezone = z.string().refine((zone) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}, 'is not a known timezone');

export const roadside = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  radius: z.coerce.number().int().min(500).max(50000).default(20000),
  need: z.enum(ROADSIDE_VALUES).optional(),
});

export const shopAvailability = z.object({ available: z.boolean() });

export const adminBusiness = z.object({
  roadsideServices: z.array(z.enum(ROADSIDE_VALUES)).max(ROADSIDE_VALUES.length).default([]),
  roadsideAvailable: z.boolean().default(false),
  roadsideVerified: z.boolean().default(false),
  comesToYou: z.boolean().default(false),
  whatsapp: z
    .union([z.string().trim().regex(/^\+[1-9]\d{7,14}$/, 'use the international format, e.g. +92 followed by the number, no spaces'), z.literal('')])
    .nullish(),
  roadsideRate: z.string().trim().max(120).nullish(),
  name: text(2, 120),
  description: z.string().trim().max(2000).nullish(),
  categoryId: z.uuid(),
  phone: z.string().trim().max(30).nullish(),
  website: z.union([z.url({ protocol: /^https?$/ }).max(500), z.literal('')]).nullish(),
  priceLevel: z.number().int().min(1).max(4).nullish(),
  timezone: timezone.default('UTC'),
  featured: z.boolean().default(false),
  active: z.boolean().default(true),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  address: z.string().trim().max(300).default(''),
  city: z.string().trim().max(100).default(''),
  state: z.string().trim().max(100).nullish(),
  country: z.string().trim().max(100).default(''),
  postalCode: z.string().trim().max(20).nullish(),
  hours: z
    .array(
      z.object({
        dayOfWeek: z.number().int().min(0).max(6),
        opensAt: z.number().int().min(0).max(1439),
        closesAt: z.number().int().min(0).max(1440),
      }),
    )
    .max(21)
    .default([]),
  images: z.array(httpsUrl).max(10).default([]),
});

// Local Pakistani mobile numbers are accepted and stored in international form.
const shopPhone = z
  .string()
  .transform((value) => value.replace(/[\s()-]/g, '').replace(/^0(3\d{9})$/, '+92$1'))
  .pipe(z.string().regex(/^\+[1-9]\d{7,14}$/, 'enter a mobile number such as 03XXXXXXXXX or +country code'));

export const shopRegistration = z
  .object({
    name: text(2, 80),
    type: z.enum(SHOP_TYPES.map((t) => t.value)),
    phone: shopPhone,
    services: z.array(z.enum(ROADSIDE_VALUES)).min(1, 'choose at least one').max(ROADSIDE_VALUES.length),
    comesToYou: z.boolean().default(false),
    rate: z.string().trim().max(120).default(''),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    address: z.string().trim().max(200).default(''),
    city: z.string().trim().max(100).default(''),
    opensAt: z.number().int().min(0).max(1439).optional(),
    closesAt: z.number().int().min(0).max(1440).optional(),
    timezone: timezone.default('UTC'),
  })
  .refine((v) => (v.opensAt === undefined) === (v.closesAt === undefined), {
    path: ['closesAt'],
    message: 'give both opening and closing time',
  });

export const adminReviewUpdate = z.object({ hidden: z.boolean() });
export const adminReportUpdate = z.object({ status: z.enum(['RESOLVED', 'DISMISSED']), hideReview: z.boolean().default(false) });
export const adminConfig = z.object({ key: z.string().regex(/^[a-z0-9_.]{2,60}$/), value: z.string().max(2000) });
export const adminBroadcast = z.object({ title: text(2, 100), body: text(2, 500) });
