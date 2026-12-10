'use client';

import { useMutation } from '@tanstack/react-query';
import { LocateFixed, MapPin } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { api } from '@/client/api';
import { useApp, useLocate } from '@/client/hooks';
import { manageLink, saveShopKey } from '@/client/shop-keys';
import { ROADSIDE_SERVICES, SHOP_TYPES } from '@/lib/roadside';
import LocationNotice from './LocationNotice';
import Map from './Map';

const FALLBACK = { latitude: 31.5204, longitude: 74.3587 };

const toMinutes = (value) => {
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
};

function Done({ result, phone }) {
  const [copied, setCopied] = useState(false);
  const link = manageLink(result.key);
  return (
    <div className="page narrow stack">
      <h1>{result.shop.name} is listed</h1>
      <p>Customers can see it now, marked “Not verified”.</p>
      <p className="notice warning">
        Save your private link. It is the only way to switch your shop on and off. Do not share it.
      </p>
      <p className="shop-link">{link}</p>
      <button type="button" className="button" onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true))}>
        {copied ? 'Copied' : 'Copy link'}
      </button>
      <a
        className="button"
        href={`https://wa.me/${phone.replace(/\D/g, '').replace(/^0/, '92')}?text=${encodeURIComponent(`My NearbyNow shop link: ${link}`)}`}
        target="_blank"
        rel="noreferrer"
      >
        Send it to my WhatsApp
      </a>
      <Link className="button primary" href="/my-shop">
        Open My shop
      </Link>
    </div>
  );
}

export default function AddShop() {
  const { device, locationStatus } = useApp();
  const locate = useLocate();
  const [picked, setPicked] = useState(null);
  const [phone, setPhone] = useState('');
  const position = picked ?? device;
  const save = useMutation({
    mutationFn: (body) => api.post('/shops', body),
    onSuccess: ({ key }) => saveShopKey(key),
  });

  function submit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const [opens, closes] = [form.get('opens'), form.get('closes')];
    save.mutate({
      name: form.get('name'),
      type: form.get('type'),
      phone,
      services: form.getAll('services'),
      comesToYou: form.has('comesToYou'),
      rate: form.get('rate'),
      address: form.get('address'),
      city: form.get('city'),
      ...(opens && closes && { opensAt: toMinutes(opens), closesAt: toMinutes(closes) }),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      ...position,
    });
  }

  if (save.data) return <Done result={save.data} phone={phone} />;

  return (
    <div className="page narrow">
      <h1>Add your shop</h1>
      <p>Free, no account needed.</p>
      <form className="stack" onSubmit={submit}>
        <label className="field">
          Shop name
          <input name="name" required minLength={2} maxLength={80} />
        </label>
        <label className="field">
          Type
          <select name="type">
            {SHOP_TYPES.map((t) => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </label>
        <label className="field">
          Phone / WhatsApp number
          <input type="tel" required placeholder="03XX XXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <fieldset className="checks">
          <legend>What do you do?</legend>
          {ROADSIDE_SERVICES.map((s) => (
            <label key={s.value}>
              <input type="checkbox" name="services" value={s.value} /> {s.label}
            </label>
          ))}
        </fieldset>
        <label className="checks">
          <span><input type="checkbox" name="comesToYou" /> I can go to the customer</span>
        </label>
        <label className="field">
          Approximate rate
          <input name="rate" maxLength={120} placeholder="e.g. Puncture from Rs …" />
        </label>
        <label className="field">
          Opens (optional)
          <input type="time" name="opens" />
        </label>
        <label className="field">
          Closes (optional)
          <input type="time" name="closes" />
        </label>
        <label className="field">
          Street address
          <input name="address" maxLength={200} />
        </label>
        <label className="field">
          City
          <input name="city" maxLength={100} />
        </label>

        <p>Shop location: stand at your shop and use your location, or drag the map until the pin is on it.</p>
        {locationStatus !== 'idle' && <LocationNotice />}
        <button
          type="button"
          className="button"
          onClick={() => {
            setPicked(null);
            locate();
          }}
        >
          <LocateFixed size={16} aria-hidden="true" /> Use my current location
        </button>
        <div className="picker">
          <Map center={position ?? FALLBACK} zoom={16} onMoved={setPicked} />
          <MapPin className="picker-pin" size={34} aria-hidden="true" />
        </div>

        {save.error && (
          <p className="field-error" role="alert">
            {save.error.message} {save.error.details?.join(', ')}
          </p>
        )}
        {!position && <p className="muted">Set the location to continue.</p>}
        <p className="muted">Your shop name, number and location will be public.</p>
        <button type="submit" className="button primary" disabled={!position || save.isPending}>
          {save.isPending ? 'Adding…' : 'Add my shop'}
        </button>
      </form>
    </div>
  );
}
