import { useState } from 'react';
import { ScrollView, Share, Text, View } from 'react-native';
import { DAY_NAMES } from '../../../src/lib/constants';
import { formatDistance, formatDuration } from '../../../src/lib/geo';
import { formatMinutes } from '../../../src/lib/hours';
import { SITE_URL } from '../api';
import Map from '../components/Map';
import { Button, Loading, Notice, open, styles } from '../components/ui';
import { useApi } from '../hooks';
import { useLocation } from '../location';

export default function PlaceScreen({ route }) {
  const { placeRef } = route.params;
  const { position } = useLocation();
  const [wantRoute, setWantRoute] = useState(false);
  const place = useApi('/places/details', { ref: placeRef, lat: position?.latitude, lng: position?.longitude });
  const p = place.data;
  const directions = useApi(wantRoute && position && p ? '/directions' : null, {
    fromLat: position?.latitude,
    fromLng: position?.longitude,
    toLat: p?.coordinates.latitude,
    toLng: p?.coordinates.longitude,
  });

  if (place.error) return <Notice onRetry={place.reload}>{place.error.message}</Notice>;
  if (!p) return <Loading />;

  const { latitude, longitude } = p.coordinates;
  const hours = [
    ...p.hours.map((h) => `${DAY_NAMES[h.dayOfWeek]} ${formatMinutes(h.opensAt)}–${formatMinutes(h.closesAt)}`),
    ...p.hoursText,
  ];

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>{p.name}</Text>
      <Text style={styles.muted}>
        {[
          p.distanceMeters !== null && `${formatDistance(p.distanceMeters)} away`,
          p.rating !== null && `★ ${p.rating.toFixed(1)} (${p.ratingCount})`,
          p.openNow !== null && (p.openNow ? 'Open' : 'Closed'),
        ]
          .filter(Boolean)
          .join(' · ')}
      </Text>

      <View style={styles.wrap}>
        <Button primary icon="navigate" title="Show route" onPress={() => setWantRoute(true)} disabled={!position} />
        {!!p.phone && <Button icon="call" title="Call" onPress={() => open(`tel:${p.phone.split(';')[0].replace(/[^+\d]/g, '')}`)} />}
        {!!p.website && /^https?:\/\//i.test(p.website) && <Button icon="globe" title="Website" onPress={() => open(p.website)} />}
        <Button
          icon="share-social"
          title="Share"
          onPress={() => Share.share({ message: `${p.name}\n${SITE_URL}/place?ref=${encodeURIComponent(p.ref)}` })}
        />
        <Button
          icon="map"
          title="Turn-by-turn in Google Maps"
          onPress={() => open(`https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`)}
        />
      </View>

      {directions.loading && <Loading />}
      {directions.error && <Notice onRetry={directions.reload}>{directions.error.message}</Notice>}
      {directions.data && (
        <Text style={styles.title}>
          {formatDuration(directions.data.durationSeconds)} · {formatDistance(directions.data.distanceMeters)} by road
        </Text>
      )}
      <Map center={p.coordinates} places={[p]} path={directions.data?.path} delta={0.01} height={280} />
      {directions.data && <Text style={styles.muted}>{directions.data.attribution}. Estimates exclude live traffic.</Text>}

      <View style={styles.card}>
        <Text style={styles.title}>Address</Text>
        <Text style={styles.text}>{p.address.formatted ?? 'Not available'}</Text>
        <Text style={styles.title}>Phone</Text>
        <Text style={styles.text}>{p.phone ?? 'Not available'}</Text>
        <Text style={styles.title}>Opening hours</Text>
        <Text style={styles.text}>{hours.length ? hours.join('\n') : 'Not available'}</Text>
      </View>
      {!!p.description && <Text style={styles.text}>{p.description}</Text>}
      {p.attribution && <Text style={styles.muted}>Place data {p.attribution}</Text>}
    </ScrollView>
  );
}
