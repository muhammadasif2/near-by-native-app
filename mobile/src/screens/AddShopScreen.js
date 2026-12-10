import { useState } from 'react';
import { ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { ROADSIDE_SERVICES, SHOP_TYPES } from '../../../src/lib/roadside';
import { api } from '../api';
import Map from '../components/Map';
import { Button, Chip, LocationNotice, Notice, styles } from '../components/ui';
import { useLocation } from '../location';
import { addShopKey } from '../shop-keys';

const toMinutes = (value) => {
  const match = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(value.trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
};

const FIELDS = [
  ['name', 'Shop name', { maxLength: 80 }],
  ['phone', 'Phone / WhatsApp number (03XXXXXXXXX)', { keyboardType: 'phone-pad' }],
  ['rate', 'Approximate rate (optional)', { maxLength: 120 }],
  ['address', 'Street address (optional)', { maxLength: 200 }],
  ['city', 'City (optional)', { maxLength: 100 }],
  ['opens', 'Opens, 24-hour e.g. 09:00 (optional)', { keyboardType: 'numbers-and-punctuation' }],
  ['closes', 'Closes, e.g. 21:00 (optional)', { keyboardType: 'numbers-and-punctuation' }],
];

export default function AddShopScreen({ navigation }) {
  const { position, locate } = useLocation();
  const [form, setForm] = useState({ name: '', phone: '', rate: '', address: '', city: '', opens: '', closes: '' });
  const [type, setType] = useState(SHOP_TYPES[0].value);
  const [services, setServices] = useState([]);
  const [comesToYou, setComesToYou] = useState(false);
  const [picked, setPicked] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const spot = picked ?? position;

  const toggle = (value) =>
    setServices((current) => (current.includes(value) ? current.filter((v) => v !== value) : [...current, value]));

  const submit = async () => {
    const { opens, closes, ...fields } = form;
    const [opensAt, closesAt] = [toMinutes(opens), toMinutes(closes)];
    if ((opens || closes) && (opensAt === null || closesAt === null)) {
      return setError('Give both opening and closing time like 09:00 and 21:00, or leave both empty.');
    }
    setSaving(true);
    setError(null);
    try {
      const { key } = await api('/shops', {
        method: 'POST',
        body: {
          ...fields,
          type,
          services,
          comesToYou,
          ...(opens && { opensAt, closesAt }),
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          latitude: spot.latitude,
          longitude: spot.longitude,
        },
      });
      await addShopKey(key);
      navigation.goBack();
    } catch (e) {
      setError(e.message);
      setSaving(false);
    }
  };

  const input = ([key, label, props]) => (
    <View key={key} style={{ gap: 4 }}>
      <Text style={styles.muted}>{label}</Text>
      <TextInput style={styles.input} value={form[key]} onChangeText={(value) => setForm({ ...form, [key]: value })} {...props} />
    </View>
  );

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {FIELDS.slice(0, 2).map(input)}
      <Text style={styles.title}>Type</Text>
      <View style={styles.wrap}>
        {SHOP_TYPES.map((t) => (
          <Chip key={t.value} title={t.label} selected={type === t.value} onPress={() => setType(t.value)} />
        ))}
      </View>
      <Text style={styles.title}>What do you do?</Text>
      <View style={styles.wrap}>
        {ROADSIDE_SERVICES.map((s) => (
          <Chip key={s.value} title={s.label} selected={services.includes(s.value)} onPress={() => toggle(s.value)} />
        ))}
      </View>
      <View style={[styles.row, styles.card]}>
        <Text style={[styles.text, styles.grow]}>I can go to the customer</Text>
        <Switch value={comesToYou} onValueChange={setComesToYou} />
      </View>
      {FIELDS.slice(2).map(input)}

      <Text style={styles.title}>Shop location</Text>
      <Text style={styles.muted}>Stand at your shop and use your location, or tap the map on your shop.</Text>
      <LocationNotice />
      <Button
        icon="locate"
        title="Use my current location"
        onPress={() => {
          setPicked(null);
          locate();
        }}
      />
      {spot && (
        <Map center={spot} places={[{ ref: 'shop', name: 'Your shop', coordinates: spot }]} delta={0.005} onPick={setPicked} />
      )}

      {error && <Notice>{error}</Notice>}
      <Text style={styles.muted}>Your shop name, number and location will be public.</Text>
      <Button
        primary
        title={saving ? 'Adding…' : 'Add my shop'}
        onPress={submit}
        disabled={saving || !spot || !form.name.trim() || !form.phone.trim() || !services.length}
      />
    </ScrollView>
  );
}
