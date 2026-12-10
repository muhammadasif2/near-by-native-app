'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Store } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';
import { request } from '@/client/api';
import { forgetShopKey, saveShopKey, useShopKeys } from '@/client/shop-keys';
import { serviceLabel } from '@/lib/roadside';
import { Empty, ErrorState, Skeletons } from './States';

async function shopRequest(key, method = 'GET', body) {
  const response = await fetch('/api/v1/shops/mine', {
    method,
    headers: { 'x-shop-key': key, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const json = await response.json();
  if (!response.ok) throw Object.assign(new Error(json.error.message), { status: response.status });
  return json.data;
}

function Shop({ shopKey }) {
  const client = useQueryClient();
  const queryKey = ['my-shop', shopKey];
  const shop = useQuery({ queryKey, queryFn: () => shopRequest(shopKey), retry: false });
  const toggle = useMutation({
    mutationFn: () => shopRequest(shopKey, 'PATCH', { available: !shop.data.available }),
    onSuccess: (data) => {
      client.setQueryData(queryKey, data);
      client.invalidateQueries({ queryKey: ['roadside'] });
    },
  });
  const remove = useMutation({
    mutationFn: () => shopRequest(shopKey, 'DELETE'),
    onSuccess: () => forgetShopKey(shopKey),
  });

  if (shop.isPending) return <Skeletons count={1} />;
  if (shop.isError) {
    return (
      <>
        <ErrorState error={shop.error} onRetry={shop.refetch} />
        {shop.error.status === 404 && (
          <button type="button" className="link" onClick={() => forgetShopKey(shopKey)}>
            Forget this link
          </button>
        )}
      </>
    );
  }
  const { name, services, available, closedByHours } = shop.data;
  const error = toggle.error ?? remove.error;
  return (
    <article className="card helper">
      <h2>{name}</h2>
      <p className="helper-meta">{services.map(serviceLabel).join(', ')}</p>
      <p role="status">
        <span className={`badge ${available ? 'good' : 'bad'}`}>{available ? 'Available' : 'Not available'}</span>
      </p>
      {available && closedByHours && (
        <p className="notice warning">Your opening hours say you are closed now, so customers cannot see you.</p>
      )}
      {error && <p className="field-error">{error.message}</p>}
      <button
        type="button"
        className={`button block${available ? '' : ' primary'}`}
        onClick={() => toggle.mutate()}
        disabled={toggle.isPending}
      >
        {available ? 'Stop taking requests' : 'I am available now'}
      </button>
      <button
        type="button"
        className="link"
        onClick={() => window.confirm(`Remove ${name} from NearbyNow?`) && remove.mutate()}
        disabled={remove.isPending}
      >
        Remove my shop
      </button>
    </article>
  );
}

export default function MyShops() {
  const keys = useShopKeys();

  // Opening the private link on a new phone remembers the shop there.
  useEffect(() => {
    const key = new URLSearchParams(window.location.hash.slice(1)).get('key');
    if (key) saveShopKey(key);
  }, []);

  return (
    <div className="page narrow">
      <h1>My shop</h1>
      {keys.map((key) => (
        <Shop key={key} shopKey={key} />
      ))}
      {!keys.length && (
        <Empty title="No shop on this phone yet" icon={Store}>
          <p>Open your private shop link, or add your shop.</p>
        </Empty>
      )}
      <Link className="button block" href="/add-shop">
        Add a shop
      </Link>
    </div>
  );
}
