'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { actions, makeStore } from '@/client/store';

const KEY = 'nn.prefs';

/** Preferences stay on this device only. */
function Preferences() {
  const dispatch = useDispatch();
  const { hydrated, filters, theme, center, label } = useSelector((s) => s.app);

  useEffect(() => {
    let saved = {};
    try {
      saved = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    } catch {
      localStorage.removeItem(KEY);
    }
    dispatch(actions.hydrated(saved));
  }, [dispatch]);

  useEffect(() => {
    if (hydrated) localStorage.setItem(KEY, JSON.stringify({ filters, theme, center, label }));
  }, [hydrated, filters, theme, center, label]);

  useEffect(() => {
    if (!hydrated) return;
    if (theme === 'system') delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }, [hydrated, theme]);

  return null;
}

export default function Providers({ children }) {
  const [store] = useState(makeStore);
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            // Retry only network and server failures, once.
            retry: (count, error) => count < 1 && (!error.status || error.status >= 500),
          },
        },
      }),
  );
  return (
    <Provider store={store}>
      <QueryClientProvider client={client}>
        <Preferences />
        {children}
      </QueryClientProvider>
    </Provider>
  );
}
