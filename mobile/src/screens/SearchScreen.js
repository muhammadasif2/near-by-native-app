import { useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';
import { Button, Loading, Notice, PlaceRow, styles } from '../components/ui';
import { useApi } from '../hooks';
import { useLocation } from '../location';

export default function SearchScreen({ navigation }) {
  const { position } = useLocation();
  const [text, setText] = useState('');
  const [q, setQ] = useState('');
  const categories = useApi('/categories');
  const results = useApi(q ? '/search' : null, { q, lat: position?.latitude, lng: position?.longitude });
  const submit = () => setQ(text.trim());

  return (
    <View style={styles.screen}>
      <View style={styles.content}>
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          onSubmitEditing={submit}
          returnKeyType="search"
          placeholder="e.g. hotel in Lahore"
          maxLength={120}
        />
        <Button primary title="Search" icon="search" onPress={submit} disabled={!text.trim()} />
      </View>
      <FlatList
        data={results.data?.items ?? []}
        keyExtractor={(place) => place.ref}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <View>
            {results.loading && <Loading />}
            {results.error && <Notice onRetry={results.reload}>{results.error.message}</Notice>}
            {results.data?.warning && <Notice>{results.data.warning}</Notice>}
          </View>
        }
        ListEmptyComponent={results.data && !results.data.warning ? <Text style={styles.text}>Nothing found.</Text> : null}
        renderItem={({ item }) => (
          <PlaceRow
            place={item}
            category={categories.data?.find((c) => c.slug === item.categorySlug)}
            onPress={() => navigation.navigate('Place', { placeRef: item.ref })}
          />
        )}
        ListFooterComponent={
          results.data?.attribution ? <Text style={styles.muted}>Place data {results.data.attribution}</Text> : null
        }
      />
    </View>
  );
}
