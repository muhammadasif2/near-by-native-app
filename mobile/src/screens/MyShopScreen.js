import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import { Alert, ScrollView, Share, Text, TextInput, View } from 'react-native';
import { serviceLabel } from '../../../src/lib/roadside';
import { api, SITE_URL } from '../api';
import { Button, Loading, Notice, styles } from '../components/ui';
import { addShopKey, keyFrom, loadShopKeys, removeShopKey } from '../shop-keys';
import { colors } from '../theme';

function Shop({ shopKey, onForget }) {
  const [shop, setShop] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const send = useCallback(
    async (options) => {
      setBusy(true);
      setError(null);
      try {
        const data = await api('/shops/mine', { shopKey, ...options });
        if (data) setShop(data);
        return true;
      } catch (e) {
        setError(e);
        return false;
      } finally {
        setBusy(false);
      }
    },
    [shopKey],
  );
  useFocusEffect(
    useCallback(() => {
      send();
    }, [send]),
  );

  const remove = () =>
    Alert.alert('Remove shop', `Remove ${shop.name} from NearbyNow?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => (await send({ method: 'DELETE' })) && onForget(),
      },
    ]);

  if (!shop) {
    if (!error) return <Loading />;
    return (
      <View style={styles.card}>
        <Notice onRetry={() => send()}>{error.message}</Notice>
        {error.status === 404 && <Button title="Forget this link" onPress={onForget} />}
      </View>
    );
  }
  return (
    <View style={styles.card}>
      <Text style={styles.heading}>{shop.name}</Text>
      <Text style={styles.muted}>{shop.services.map(serviceLabel).join(', ')}</Text>
      <Text style={[styles.title, { color: shop.available ? colors.good : colors.bad }]}>
        {shop.available ? 'Available' : 'Not available'}
      </Text>
      {shop.available && shop.closedByHours && (
        <Notice>Your opening hours say you are closed now, so customers cannot see you.</Notice>
      )}
      {error && <Notice>{error.message}</Notice>}
      <Button
        primary={!shop.available}
        title={shop.available ? 'Stop taking requests' : 'I am available now'}
        disabled={busy}
        onPress={() => send({ method: 'PATCH', body: { available: !shop.available } })}
      />
      <Button
        icon="key"
        title="Save my private link"
        onPress={() => Share.share({ message: `My NearbyNow shop link (keep private): ${SITE_URL}/my-shop#key=${shopKey}` })}
      />
      <Button title="Remove my shop" disabled={busy} onPress={remove} />
    </View>
  );
}

export default function MyShopScreen({ navigation }) {
  const [keys, setKeys] = useState(null);
  const [link, setLink] = useState('');
  useFocusEffect(
    useCallback(() => {
      loadShopKeys().then(setKeys);
    }, []),
  );

  const addLink = async () => {
    const key = keyFrom(link);
    if (!key) return Alert.alert('Not a shop link', 'Paste the whole private link you saved.');
    setKeys(await addShopKey(key));
    setLink('');
  };

  if (!keys) return <Loading />;
  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {keys.map((key) => (
        <Shop key={key} shopKey={key} onForget={async () => setKeys(await removeShopKey(key))} />
      ))}
      {!keys.length && <Text style={styles.text}>No shop on this phone yet.</Text>}
      <Button primary icon="add" title="Add a shop (free)" onPress={() => navigation.navigate('AddShop')} />
      <Text style={styles.muted}>Added your shop on the website? Paste its private link here.</Text>
      <TextInput style={styles.input} value={link} onChangeText={setLink} autoCapitalize="none" autoCorrect={false} placeholder="Private shop link" />
      <Button title="Add from link" onPress={addLink} disabled={!link.trim()} />
    </ScrollView>
  );
}
