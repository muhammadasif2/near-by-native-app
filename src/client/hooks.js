'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { api, hasSessionHint, setSessionHint } from './api';
import { actions, initialState } from './store';

export function useDebounced(value, delay = 350) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

const GEO_ERRORS = { 1: 'denied', 2: 'unavailable', 3: 'timeout' };

/** Reads the position once, on demand. There is no background tracking. */
export function useLocate() {
  const dispatch = useDispatch();
  return useCallback(() => {
    if (!navigator.geolocation || !window.isSecureContext) {
      dispatch(actions.locationFailed('unsupported'));
      return;
    }
    dispatch(actions.locating());
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => dispatch(actions.located({ latitude: coords.latitude, longitude: coords.longitude })),
      (error) => dispatch(actions.locationFailed(GEO_ERRORS[error.code] ?? 'unavailable')),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }, [dispatch]);
}

const subscribeNever = () => () => {};

/**
 * Stored preferences exist only in the browser, so hydration must first match the
 * server render and then switch to the real state.
 */
export function useApp() {
  const state = useSelector((root) => root.app);
  const mounted = useSyncExternalStore(subscribeNever, () => true, () => false);
  return mounted ? state : initialState;
}

export function useSession() {
  const query = useQuery({
    queryKey: ['session'],
    queryFn: async () => {
      if (!hasSessionHint()) return null;
      try {
        return await api.get('/users/me');
      } catch (error) {
        if (error.status === 401) return null;
        throw error;
      }
    },
    staleTime: 60_000,
  });
  return { user: query.data ?? null, loading: query.isPending };
}

export function useAuthActions() {
  const client = useQueryClient();
  return {
    signedIn(user) {
      setSessionHint(true);
      client.removeQueries({ queryKey: ['favorites'] });
      client.setQueryData(['session'], user);
    },
    signedOut() {
      setSessionHint(false);
      client.clear();
      client.setQueryData(['session'], null);
    },
  };
}

/** Returns true when signed in, otherwise sends the visitor to sign in and back. */
export function useRequireSignIn() {
  const { user } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  return () => {
    if (user) return true;
    const here = `${pathname}${window.location.search}`;
    router.push(`/login?next=${encodeURIComponent(here)}`);
    return false;
  };
}

export function useFavorites() {
  const { user } = useSession();
  const { device } = useApp();
  return useQuery({
    queryKey: ['favorites', device],
    queryFn: () => api.get('/favorites', { lat: device?.latitude, lng: device?.longitude }),
    enabled: Boolean(user),
  });
}

export function useToggleFavorite(ref) {
  const client = useQueryClient();
  const requireSignIn = useRequireSignIn();
  const favorites = useFavorites();
  const saved = Boolean(favorites.data?.some((f) => f.place.ref === ref));
  const mutation = useMutation({
    mutationFn: () => (saved ? api.delete('/favorites', { ref }) : api.post('/favorites', { ref })),
    onSuccess: () => client.invalidateQueries({ queryKey: ['favorites'] }),
  });
  return {
    saved,
    pending: mutation.isPending,
    error: mutation.error,
    toggle: () => requireSignIn() && mutation.mutate(),
  };
}

export function useCategories() {
  return useQuery({ queryKey: ['categories'], queryFn: () => api.get('/categories'), staleTime: 300_000 });
}
