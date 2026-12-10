import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';
import { DEFAULT_RADIUS_METERS, SEARCH_RADIUS_KM } from '../../../src/lib/constants';
import Map from '../components/Map';
import { Button, Chip, Chips, Loading, LocationNotice, Notice, PlaceRow, styles } from '../components/ui';
import { useApi } from '../hooks';
import { useLocation } from '../location';

export default function NearbyScreen({ navigation }) {
  const { position, locate } = useLocation();
  const [category, setCategory] = useState('restaurants');
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_METERS / 1000);
  const [showMap, setShowMap] = useState(false);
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
  const choose = (setter) => (value) => {
    setter(value);
    setPageSize(20);
  };

  return (
    <View style={styles.screen}>
      <Chips>
        {categories.data?.map((c) => (
          <Chip key={c.slug} title={c.name} selected={c.slug === category} onPress={() => choose(setCategory)(c.slug)} />
        ))}
      </Chips>
      <Chips>
        <Chip title={showMap ? 'Hide map' : 'Show map'} onPress={() => setShowMap(!showMap)} />
        {SEARCH_RADIUS_KM.map((km) => (
          <Chip key={km} title={`${km} km`} selected={km === radiusKm} onPress={() => choose(setRadiusKm)(km)} />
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
              {widerKm && <Button title={`Search within ${widerKm} km`} onPress={() => choose(setRadiusKm)(widerKm)} />}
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
