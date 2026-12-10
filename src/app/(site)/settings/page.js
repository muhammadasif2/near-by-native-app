'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useDispatch } from 'react-redux';
import { api } from '@/client/api';
import { useApp, useAuthActions, useSession } from '@/client/hooks';
import { actions } from '@/client/store';
import Field from '@/components/Field';
import { PASSWORD_MIN_LENGTH, SEARCH_RADIUS_KM } from '@/lib/constants';

function ChangePassword() {
  const change = useMutation({
    mutationFn: (form) => api.post('/auth/change-password', Object.fromEntries(new FormData(form))),
    onSuccess: (_data, form) => form.reset(),
  });
  return (
    <form
      className="card stack"
      onSubmit={(e) => {
        e.preventDefault();
        change.mutate(e.currentTarget);
      }}
    >
      <strong>Change password</strong>
      <Field label="Current password">
        <input type="password" name="currentPassword" autoComplete="current-password" required />
      </Field>
      <Field label="New password">
        <input type="password" name="newPassword" autoComplete="new-password" minLength={PASSWORD_MIN_LENGTH} required />
      </Field>
      {change.error && <p className="field-error">{change.error.details?.join(', ') ?? change.error.message}</p>}
      {change.isSuccess && <p role="status">Password changed. Other devices were signed out.</p>}
      <button type="submit" className="button" disabled={change.isPending}>
        Change password
      </button>
    </form>
  );
}

function DeleteAccount() {
  const [password, setPassword] = useState('');
  const { signedOut } = useAuthActions();
  const router = useRouter();
  const remove = useMutation({
    mutationFn: () => api.delete('/users/me', { password }),
    onSuccess: () => {
      signedOut();
      router.push('/');
    },
  });
  return (
    <form
      className="card stack"
      onSubmit={(e) => {
        e.preventDefault();
        if (window.confirm('Permanently delete your account, reviews and saved places?')) remove.mutate();
      }}
    >
      <strong>Delete account</strong>
      <p className="muted">This removes your profile, reviews and saved places. It cannot be undone.</p>
      <Field label="Confirm your password">
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
      </Field>
      {remove.error && <p className="field-error">{remove.error.message}</p>}
      <button type="submit" className="button danger" disabled={!password || remove.isPending}>
        Delete my account
      </button>
    </form>
  );
}

export default function SettingsPage() {
  const { theme, filters } = useApp();
  const dispatch = useDispatch();
  const { user } = useSession();
  const client = useQueryClient();
  const clear = useMutation({
    mutationFn: () => api.delete('/users/me/search-history'),
    onSuccess: () => client.invalidateQueries({ queryKey: ['search-history'] }),
  });

  return (
    <div className="page narrow">
      <h1>Settings</h1>
      <Field label="Theme">
        <select value={theme} onChange={(e) => dispatch(actions.setTheme(e.target.value))}>
          <option value="system">Match my device</option>
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </Field>
      <Field label="Default search distance">
        <select value={filters.radius} onChange={(e) => dispatch(actions.setFilters({ radius: Number(e.target.value) }))}>
          {SEARCH_RADIUS_KM.map((km) => (
            <option key={km} value={km * 1000}>
              {km} km
            </option>
          ))}
        </select>
      </Field>
      <p className="muted">
        Location is read only while you use the site, never in the background. You can revoke access in your browser’s
        site settings.
      </p>
      {user && (
        <>
          <button type="button" className="button" onClick={() => clear.mutate()} disabled={clear.isPending}>
            {clear.isSuccess ? 'Search history cleared' : 'Clear search history'}
          </button>
          <ChangePassword />
          <DeleteAccount />
        </>
      )}
      <p className="links">
        <Link href="/welcome">Introduction</Link>
        <Link href="/about">About</Link>
        <Link href="/privacy">Privacy Policy</Link>
        <Link href="/terms">Terms and Conditions</Link>
      </p>
    </div>
  );
}
