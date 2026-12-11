import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { formatDistance } from '../../../src/lib/geo';
import { mapCategoriesFor, ROADSIDE_SERVICES, serviceLabel, whatsappChat, whatsappHref } from '../../../src/lib/roadside';
import { SITE_URL } from '../api';
import { Button, Chip, Chips, Loading, LocationNotice, Notice, open, PlaceRow, styles } from '../components/ui';
import { useApi } from '../hooks';
import { useLocation } from '../location';

const RADIUS = 20000;
const MAP_TYPES = ['tyre-shops', 'mechanics', 'petrol-pumps'];

function Helper({ helper: h, need, position, onPlace, supportEmail }) {
  return (
    <View style={styles.card}>
      <Text style={styles.title}>{h.name}</Text>
      <Text style={styles.muted}>{[formatDistance(h.distanceMeters), h.address].filter(Boolean).join(' · ')}</Text>
      <Text style={styles.muted}>
        {[h.verified ? '✔ Verified' : 'Not verified', h.comesToYou && 'Comes to you', h.services.map(serviceLabel).join(', ')]
          .filter(Boolean)
          .join(' · ')}
      </Text>
      {!!h.rate && <Text style={styles.text}>Approximate rate: {h.rate}</Text>}
      <View style={styles.wrap}>
        {!!h.whatsapp && (
          <>
            <Button primary icon="logo-whatsapp" title="Call on WhatsApp" onPress={() => open(whatsappChat(h.whatsapp))} />
            <Button
              icon="location"
              title="Send my location"
              onPress={() => open(whatsappHref(h.whatsapp, need, position, SITE_URL))}
            />
          </>
        )}
        {!!h.phone && <Button icon="call" title="Phone call" onPress={() => open(`tel:${h.phone.replace(/[^\d+]/g, '')}`)} />}
        <Button icon="navigate" title="Details & route" onPress={onPlace} />
      </View>
      {!!h.whatsapp && <Text style={styles.muted}>WhatsApp opens the chat: tap the phone icon there to call.</Text>}
      {!!supportEmail && (
        <Text
          style={styles.muted}
          accessibilityRole="link"
          onPress={() => open(`mailto:${supportEmail}?subject=${encodeURIComponent(`Report shop ${h.name} (${h.ref})`)}`)}
        >
          Report this listing
        </Text>
      )}
    </View>
  );
}

export default function HelpScreen({ navigation }) {
  const { position, locate } = useLocation();
  const [need, setNeed] = useState(null);
  const where = { lat: position?.latitude, lng: position?.longitude, radius: RADIUS };
  const config = useApi('/config');
  const categories = useApi('/categories');
  const helpers = useApi(position && '/roadside', { ...where, need });
  const wanted = mapCategoriesFor(need);
  // Three fixed requests, because hooks cannot be called a varying number of times.
  const mapQueries = [
    useApi(position && wanted.includes(MAP_TYPES[0]) ? '/places/nearby' : null, { ...where, category: MAP_TYPES[0] }),
    useApi(position && wanted.includes(MAP_TYPES[1]) ? '/places/nearby' : null, { ...where, category: MAP_TYPES[1] }),
    useApi(position && wanted.includes(MAP_TYPES[2]) ? '/places/nearby' : null, { ...where, category: MAP_TYPES[2] }),
  ];
  const mapPlaces = mapQueries
    .flatMap((query) => query.data?.items ?? [])
    // Registered shops are already listed above when they are available.
    .filter((place) => place.source !== 'local')
    .sort((a, b) => a.distanceMeters - b.distanceMeters)
    .slice(0, 20);
  const mapLoading = mapQueries.some((query) => query.loading);
  const mapProblem = mapQueries.find((query) => query.error || query.data?.warning);

  // Availability changes during the day, so refresh on returning to this tab.
  const { reload } = helpers;
  useFocusEffect(useCallback(() => reload(), [reload]));

  const refresh = () => {
    locate();
    helpers.reload();
    mapQueries.forEach((query) => query.reload());
  };
  const openPlace = (ref) => navigation.navigate('Place', { placeRef: ref });

  return (
    <View style={styles.screen}>
      <Chips>
        {ROADSIDE_SERVICES.map((s) => (
          <Chip key={s.value} title={s.label} selected={need === s.value} onPress={() => setNeed(need === s.value ? null : s.value)} />
        ))}
      </Chips>
      <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}>
        <Text style={styles.text}>Stuck on the road? Agree the price on the phone before you go.</Text>
        <LocationNotice />
        <Text style={styles.heading}>Available helpers</Text>
        {helpers.error && <Notice onRetry={helpers.reload}>{helpers.error.message}</Notice>}
        {helpers.data?.map((h) => (
          <Helper
            key={h.ref}
            helper={h}
            need={need}
            position={position}
            supportEmail={config.data?.support_email}
            onPlace={() => openPlace(h.ref)}
          />
        ))}
        {helpers.loading && !helpers.data && <Loading />}
        {helpers.data?.length === 0 && <Text style={styles.muted}>No registered helper is available nearby.</Text>}

        <Text style={styles.heading}>Nearby places from map data</Text>
        <Text style={styles.muted}>Not registered with us: we cannot confirm they are open or what they charge.</Text>
        {mapProblem && <Notice onRetry={refresh}>{mapProblem.error?.message ?? mapProblem.data.warning}</Notice>}
        {mapPlaces.map((place) => (
          <PlaceRow
            key={place.ref}
            place={place}
            category={categories.data?.find((c) => c.slug === place.categorySlug)}
            onPress={() => openPlace(place.ref)}
          />
        ))}
        {mapLoading && <Loading />}
        {position && !mapLoading && !mapProblem && !mapPlaces.length && (
          <Text style={styles.muted}>The map data has nothing like this within {RADIUS / 1000} km.</Text>
        )}
      </ScrollView>
    </View>
  );
}
