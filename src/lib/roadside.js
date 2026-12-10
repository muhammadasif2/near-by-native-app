export const ROADSIDE_SERVICES = [
  { value: 'puncture', label: 'Puncture' },
  { value: 'breakdown', label: 'Breakdown' },
  { value: 'battery', label: 'Battery' },
  { value: 'fuel', label: 'Out of fuel' },
  { value: 'towing', label: 'Towing' },
];

export const SHOP_TYPES = [
  { value: 'tyre-shops', label: 'Tyre / puncture shop' },
  { value: 'mechanics', label: 'Mechanic' },
  { value: 'petrol-pumps', label: 'Petrol pump' },
];

const MAP_CATEGORIES = {
  puncture: ['tyre-shops'],
  breakdown: ['mechanics'],
  battery: ['mechanics'],
  fuel: ['petrol-pumps'],
  towing: ['mechanics'],
};

/** Which map-data categories to list for a problem; all of them when none is chosen. */
export const mapCategoriesFor = (need) => MAP_CATEGORIES[need] ?? SHOP_TYPES.map((type) => type.value);

export const ROADSIDE_VALUES = ROADSIDE_SERVICES.map((s) => s.value);

export const serviceLabel = (value) => ROADSIDE_SERVICES.find((s) => s.value === value)?.label ?? value;

/** A WhatsApp chat with this number; the caller starts the voice call inside WhatsApp. */
export const whatsappChat = (number) => `https://wa.me/${number.replace(/\D/g, '')}`;

/** A chat with the request written out, linking to the position on this site's map. */
export function whatsappHref(number, need, position, siteOrigin) {
  const lines = [`I need roadside help${need ? `: ${serviceLabel(need)}` : ''}.`];
  if (position) {
    lines.push(`My location: ${siteOrigin}/location#${position.latitude.toFixed(6)},${position.longitude.toFixed(6)}`);
  }
  return `${whatsappChat(number)}?text=${encodeURIComponent(lines.join('\n'))}`;
}

/** Reads "#lat,lng" from a shared location link; null if it is not a real position. */
export function parsePoint(hash) {
  const match = /^#(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/.exec(hash ?? '');
  if (!match) return null;
  const [latitude, longitude] = [Number(match[1]), Number(match[2])];
  return Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180 ? { latitude, longitude } : null;
}
