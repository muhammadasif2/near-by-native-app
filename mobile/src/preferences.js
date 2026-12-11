import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useState } from 'react';
import { DEFAULT_RADIUS_METERS, SEARCH_RADIUS_KM } from '../../src/lib/constants';

const STORE = 'nn_preferences';
const DEFAULTS = { radiusKm: DEFAULT_RADIUS_METERS / 1000, showMap: false };

const Context = createContext(null);
export const usePreferences = () => useContext(Context);

/** Choices remembered on this phone; changed from Settings or the Nearby screen. */
export function PreferencesProvider({ children }) {
  const [preferences, setPreferences] = useState(DEFAULTS);

  useEffect(() => {
    SecureStore.getItemAsync(STORE)
      .then((saved) => {
        const { radiusKm, showMap } = JSON.parse(saved ?? '{}');
        setPreferences({
          radiusKm: SEARCH_RADIUS_KM.includes(radiusKm) ? radiusKm : DEFAULTS.radiusKm,
          showMap: Boolean(showMap),
        });
      })
      .catch(() => {});
  }, []);

  const save = (change) =>
    setPreferences((current) => {
      const next = { ...current, ...change };
      SecureStore.setItemAsync(STORE, JSON.stringify(next)).catch(() => {});
      return next;
    });

  return <Context.Provider value={{ ...preferences, save }}>{children}</Context.Provider>;
}
