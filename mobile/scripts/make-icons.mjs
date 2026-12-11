// Draws the app's logo and writes every icon the stores need into mobile/assets.
// Run from the project folder: node mobile/scripts/make-icons.mjs
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

// sharp is installed with the website.
const sharp = createRequire(new URL('../../package.json', import.meta.url))('sharp');
const assets = fileURLToPath(new URL('../assets/', import.meta.url));
// Pictures for the Play Store listing; they are not part of the app.
const store = fileURLToPath(new URL('../store/', import.meta.url));

const gradient = `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#2b7fff"/><stop offset="1" stop-color="#0847ad"/></linearGradient>`;

// A map pin holding a lightning bolt ("nearby, now"), on a 1024 canvas.
const PIN = 'M512 176c-141 0-252 108-252 246 0 168 188 350 235 393a25 25 0 0 0 34 0c47-43 235-225 235-393 0-138-111-246-252-246z';
const BOLT = 'M548 272 404 456h86l-30 128 160-196h-92z';
const rings = (color) => `<g fill="none" stroke="${color}" stroke-linecap="round" stroke-width="26">
  <path d="M330 790c-62 18-100 43-100 70 0 46 126 82 282 82s282-36 282-82c0-27-38-52-100-70" opacity="0.45"/></g>`;

const mark = (pin, bolt, ring) => `${rings(ring)}<path d="${PIN}" fill="${pin}"/><path d="${BOLT}" fill="${bolt}"/>`;
const svg = (body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024"><defs>${gradient}</defs>${body}</svg>`);
const scaled = (body, factor) => `<g transform="translate(512 512) scale(${factor}) translate(-512 -552)">${body}</g>`;

const background = '<rect width="1024" height="1024" fill="url(#bg)"/>';
const onBlue = mark('#ffffff', '#ff9f1c', '#ffffff');

const files = {
  'icon.png': background + scaled(onBlue, 0.92),
  'logo.png': `<rect width="1024" height="1024" rx="232" fill="url(#bg)"/>${scaled(onBlue, 0.92)}`,
  // Android may crop adaptive icons to a circle, so the mark stays inside the middle two thirds.
  'android-icon-background.png': background,
  'android-icon-foreground.png': scaled(onBlue, 0.68),
  'android-icon-monochrome.png': scaled(
    `<mask id="cut"><rect width="1024" height="1024" fill="#fff"/><path d="${BOLT}" fill="#000"/></mask>${rings('#fff')}<path d="${PIN}" fill="#fff" mask="url(#cut)"/>`,
    0.68,
  ),
  'splash-icon.png': scaled(mark('url(#bg)', '#ff9f1c', '#0b63e5'), 1),
};

for (const [name, body] of Object.entries(files)) {
  const image = sharp(svg(body));
  // The store icon must have no transparency.
  await (name === 'icon.png' ? image.flatten({ background: '#0b63e5' }) : image).png().toFile(assets + name);
  console.log(name);
}

await sharp(svg(background + scaled(onBlue, 0.92))).resize(512, 512).png().toFile(`${store}play-icon-512.png`);

const feature = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500"><defs>${gradient}</defs>
  <rect width="1024" height="500" fill="url(#bg)"/>
  <g transform="translate(60 55) scale(0.38)">${onBlue}</g>
  <g fill="#fff" font-family="Helvetica, Arial, sans-serif">
    <text x="440" y="235" font-size="84" font-weight="700">NearbyNow</text>
    <text x="442" y="300" font-size="32">Places and road help around you</text>
  </g></svg>`;
await sharp(Buffer.from(feature)).flatten({ background: '#0b63e5' }).png().toFile(`${store}feature-graphic-1024x500.png`);
console.log('store pictures');
