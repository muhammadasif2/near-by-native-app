import * as Location from 'expo-location';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const Context = createContext(null);
export const useLocation = () => useContext(Context);

const point = ({ coords }) => ({ latitude: coords.latitude, longitude: coords.longitude });

export function LocationProvider({ children }) {
  const [position, setPosition] = useState(null);
  const [status, setStatus] = useState('locating');

  const locate = useCallback(async () => {
    setStatus('locating');
    try {
      const { granted } = await Location.requestForegroundPermissionsAsync();
      if (!granted) return setStatus('denied');
      // A recent fix shows results at once; the fresh one follows.
      const last = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 });
      if (last) setPosition(point(last));
      const now = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      setPosition(point(now));
      setStatus('ready');
    } catch {
      setStatus('unavailable');
    }
  }, []);

  useEffect(() => {
    locate();
  }, [locate]);

  return <Context.Provider value={{ position, status, locate }}>{children}</Context.Provider>;
}
