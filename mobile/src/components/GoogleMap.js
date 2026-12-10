import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { colors } from '../theme';

// An Android build without a Google Maps key crashes on showing a map, so none is shown.
// Expo Go brings its own key, and iOS uses Apple Maps.
export const googleMapsAvailable =
  Platform.OS === 'ios' ||
  Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
  Boolean(Constants.expoConfig?.extra?.hasMapsKey);

const region = (center, delta) => ({ ...center, latitudeDelta: delta, longitudeDelta: delta });

export default function GoogleMap({ center, places = [], path, delta = 0.05, onPlace, onPick, height = 220, style }) {
  const map = useRef(null);

  useEffect(() => {
    if (path?.length) {
      map.current?.fitToCoordinates(path, { edgePadding: { top: 40, right: 40, bottom: 40, left: 40 } });
    }
  }, [path]);

  useEffect(() => {
    map.current?.animateToRegion(region(center, delta));
  }, [center.latitude, center.longitude, delta]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View style={[styles.box, { height }, style]}>
      <MapView
        ref={map}
        style={StyleSheet.absoluteFill}
        initialRegion={region(center, delta)}
        showsUserLocation
        onPress={onPick && ((event) => onPick(event.nativeEvent.coordinate))}
      >
        {places.map((place) => (
          <Marker
            key={place.ref}
            coordinate={place.coordinates}
            title={place.name}
            onCalloutPress={onPlace && (() => onPlace(place))}
          />
        ))}
        {path && <Polyline coordinates={path} strokeColor={colors.primary} strokeWidth={4} />}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({ box: { borderRadius: 12, overflow: 'hidden' } });
