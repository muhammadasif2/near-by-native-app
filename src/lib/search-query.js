const NEAR_ME = /\b(near\s+(me|my\s+(current\s+)?location|here)|nearby|around\s+(me|here)|close\s*by)\b/g;

const singular = (word) =>
  word.length > 3 && word.endsWith('s') && !word.endsWith('ss') ? word.slice(0, -1) : word;

const normalise = (text) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(singular)
    .join(' ');

/**
 * Interprets phrases such as "best restaurant nearby" or "hotel in Lahore".
 * `categories` supply slug, name and keywords.
 */
export function parseSearchQuery(input, categories) {
  let text = ` ${input.toLowerCase().replace(/\s+/g, ' ').trim()} `;
  const result = { text: null, categorySlug: null, location: null, sort: null, openNow: false };

  text = text.replace(NEAR_ME, ' ');
  if (/\bopen\s+now\b/.test(text)) {
    result.openNow = true;
    text = text.replace(/\bopen\s+now\b/g, ' ');
  }
  if (/\b(best|top\s+rated|highest\s+rated)\b/.test(text)) {
    result.sort = 'rating';
    text = text.replace(/\b(best|top\s+rated|highest\s+rated)\b/g, ' ');
  }
  if (/\b(nearest|closest)\b/.test(text)) {
    result.sort = 'distance';
    text = text.replace(/\b(nearest|closest)\b/g, ' ');
  }

  const location = text.match(/\s(?:in|near|at|around)\s+(.+?)\s*$/);
  if (location) {
    result.location = location[1].trim();
    text = text.slice(0, location.index);
  }

  const phrase = ` ${normalise(text)} `;
  let best = null;
  for (const category of categories) {
    const terms = [category.name, category.slug.replace(/-/g, ' '), ...(category.keywords ?? [])];
    for (const term of terms) {
      const needle = normalise(term);
      if (needle && phrase.includes(` ${needle} `) && needle.length > (best?.needle.length ?? 0)) {
        best = { slug: category.slug, needle };
      }
    }
  }

  let rest = phrase.trim();
  if (best) {
    result.categorySlug = best.slug;
    rest = phrase.replace(` ${best.needle} `, ' ').trim();
    // Filler left over after the category carries no meaning of its own.
    if (/^((a|an|the|shop|store|service|station|place)\s*)*$/.test(rest)) rest = '';
  } else {
    rest = text.trim();
  }
  result.text = rest || null;
  return result;
}
