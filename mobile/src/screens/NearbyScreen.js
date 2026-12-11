import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { FlatList, Pressable, Text, View } from 'react-native';
import { SEARCH_RADIUS_KM } from '../../../src/lib/constants';
import Map from '../components/Map';
import { Button, Chip, Chips, Loading, LocationNotice, Notice, PlaceRow, styles } from '../components/ui';
import { useApi } from '../hooks';
import { useLocation } from '../location';
import { usePreferences } from '../preferences';
import { colors } from '../theme';

export default function NearbyScreen({ navigation }) {
  const { position, locate } = useLocation();
  const [category, setCategory] = useState('restaurants');
  const { radiusKm, showMap, save } = usePreferences();
  const [pageSize, setPageSize] = useState(20);
  const categories = useApi('/categories');
  const places = useApi(position && '/places/nearby', {
    lat: position?.latitude,
    lng: position?.longitude,
    radius: radiusKm * 1000,
    category,
    pageSize,
  });

  const bySlug = (slug) => categories.data?.find((c) => c.slug === slug);
  const openPlace = (place) => navigation.navigate('Place', { placeRef: place.ref });
  const items = places.data?.items ?? [];
  const widerKm = SEARCH_RADIUS_KM.find((km) => km > radiusKm);
  const chooseCategory = (slug) => {
    setCategory(slug);
    setPageSize(20);
  };
  const chooseRadius = (km) => {
    save({ radiusKm: km });
    setPageSize(20);
  };

  return (
    <View style={styles.screen}>
      <Pressable
        accessibilityRole="button"
        onPress={() => navigation.navigate('Help')}
        style={({ pressed }) => [styles.sos, pressed && styles.faded]}
      >
        <View style={styles.sosIcon}>
          <Ionicons name="warning" size={22} color={colors.urgent} />
        </View>
        <View style={styles.grow}>
          <Text style={styles.sosTitle}>Stuck on the road?</Text>
          <Text style={styles.sosText}>Puncture, breakdown, battery or fuel help</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color="#fff" />
      </Pressable>
      <Chips>
        {categories.data?.map((c) => (
          <Chip key={c.slug} title={c.name} selected={c.slug === category} onPress={() => chooseCategory(c.slug)} />
        ))}
      </Chips>
      <Chips>
        <Chip title={showMap ? 'Hide map' : 'Show map'} onPress={() => save({ showMap: !showMap })} />
        {SEARCH_RADIUS_KM.map((km) => (
          <Chip key={km} title={`${km} km`} selected={km === radiusKm} onPress={() => chooseRadius(km)} />
        ))}
      </Chips>
      {showMap && position && (
        <Map center={position} places={items} delta={radiusKm / 55} height={260} onPlace={openPlace} />
      )}
      <FlatList
        data={items}
        keyExtractor={(place) => place.ref}
        contentContainerStyle={styles.content}
        refreshing={false}
        onRefresh={() => {
          locate();
          categories.reload();
          places.reload();
        }}
        ListHeaderComponent={
          <View style={{ gap: 10 }}>
            <LocationNotice />
            {categories.error && <Notice onRetry={categories.reload}>{categories.error.message}</Notice>}
            {places.error && <Notice onRetry={places.reload}>{places.error.message}</Notice>}
            {places.data?.warning && <Notice onRetry={places.reload}>{places.data.warning}</Notice>}
          </View>
        }
        renderItem={({ item }) => (
          <PlaceRow place={item} category={bySlug(item.categorySlug)} onPress={() => openPlace(item)} />
        )}
        ListEmptyComponent={
          places.data && !places.data.warning ? (
            <View style={styles.content}>
              <Text style={styles.text}>Nothing of this kind within {radiusKm} km.</Text>
              <Text style={styles.muted}>Some places near you may not be on the map data yet.</Text>
              {widerKm && <Button title={`Search within ${widerKm} km`} onPress={() => chooseRadius(widerKm)} />}
            </View>
          ) : null
        }
        ListFooterComponent={
          <View style={{ gap: 10 }}>
            {places.loading && <Loading />}
            {places.data?.meta.hasMore && pageSize < 100 && <Button title="Show more" onPress={() => setPageSize(pageSize + 20)} />}
            {places.data?.attribution && <Text style={styles.muted}>Place data {places.data.attribution}</Text>}
          </View>
        }
      />
    </View>
  );
}
