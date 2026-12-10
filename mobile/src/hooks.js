import { useCallback, useEffect, useState } from 'react';
import { api } from './api';

/** Loads an API path; pass null to wait. Reloads when the path or query changes. */
export function useApi(path, query) {
  const [state, setState] = useState({});
  const [attempt, setAttempt] = useState(0);
  const key = path ? JSON.stringify([path, query]) : null;
  const request = `${key}:${attempt}`;

  useEffect(() => {
    if (!key) return undefined;
    const controller = new AbortController();
    const [target, params] = JSON.parse(key);
    api(target, { query: params, signal: controller.signal })
      .then((data) => !controller.signal.aborted && setState({ request, key, data }))
      .catch((error) => !controller.signal.aborted && setState({ request, key, error }));
    return () => controller.abort();
  }, [key, request]);

  const reload = useCallback(() => setAttempt((n) => n + 1), []);
  const current = state.key === key;
  return {
    data: current ? state.data : undefined,
    error: current ? state.error : undefined,
    loading: Boolean(key) && state.request !== request,
    reload,
  };
}
