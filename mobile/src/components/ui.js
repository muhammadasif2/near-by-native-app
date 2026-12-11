import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatDistance } from '../../../src/lib/geo';
import { useLocation } from '../location';
import { categoryIcons, colors } from '../theme';

export const open = (url) => Linking.openURL(url).catch(() => {});

export function Button({ title, icon, onPress, primary, disabled }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: Boolean(disabled) }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.button, primary && styles.primary, (pressed || disabled) && styles.faded]}
    >
      {icon && <Ionicons name={icon} size={17} color={primary ? '#fff' : colors.primary} />}
      <Text style={[styles.buttonText, primary && styles.primaryText]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({ title, selected, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.primary]}
    >
      <Text style={selected ? styles.primaryText : styles.text}>{title}</Text>
    </Pressable>
  );
}

export function Chips({ children }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} contentContainerStyle={styles.chips}>
      {children}
    </ScrollView>
  );
}

export function Notice({ children, onRetry, action = 'Try again' }) {
  return (
    <View style={styles.notice}>
      <Text style={styles.text}>{children}</Text>
      {onRetry && <Button title={action} onPress={onRetry} />}
    </View>
  );
}

export const Loading = () => <ActivityIndicator style={styles.loading} color={colors.primary} size="large" />;

export function LocationNotice() {
  const { position, status, locate } = useLocation();
  if (position) return null;
  if (status === 'locating') return <Notice>Finding your location…</Notice>;
  if (status === 'denied') {
    return (
      <Notice onRetry={() => Linking.openSettings()} action="Open settings">
        Location is off for this app. Allow it, or use Search with a place name such as “hotel in Lahore”.
      </Notice>
    );
  }
  return <Notice onRetry={locate}>Your location could not be read. Turn on GPS and try again.</Notice>;
}

export function PlaceRow({ place, category, onPress }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.card, styles.row, pressed && styles.faded]}>
      <View style={[styles.avatar, { backgroundColor: category?.color ?? colors.primary }]}>
        <Ionicons name={categoryIcons[category?.slug] ?? 'location'} size={19} color="#fff" />
      </View>
      <View style={styles.grow}>
        <Text style={styles.title}>{place.name}</Text>
        <Text style={styles.muted} numberOfLines={2}>
          {[category?.name, place.address.formatted].filter(Boolean).join(' · ')}
        </Text>
        <Text style={styles.muted}>
          {[
            place.distanceMeters !== null && formatDistance(place.distanceMeters),
            place.rating !== null && `★ ${place.rating.toFixed(1)} (${place.ratingCount})`,
            place.openNow !== null && (place.openNow ? 'Open' : 'Closed'),
          ]
            .filter(Boolean)
            .join('  ·  ')}
        </Text>
      </View>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 14, gap: 10 },
  text: { color: colors.text, fontSize: 15 },
  muted: { color: colors.muted, fontSize: 13 },
  title: { color: colors.text, fontSize: 16, fontWeight: '600' },
  heading: { color: colors.text, fontSize: 20, fontWeight: '700' },
  card: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, padding: 13, gap: 6, elevation: 1, shadowColor: '#101828', shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 } },
  sos: { flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: 14, marginTop: 12, marginBottom: 4, padding: 13, borderRadius: 14, backgroundColor: colors.urgent },
  sosIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  sosTitle: { color: '#fff', fontSize: 17, fontWeight: '700' },
  sosText: { color: '#fff', fontSize: 13 },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  grow: { flex: 1 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  button: {
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.primary,
    paddingVertical: 11,
    paddingHorizontal: 14,
    backgroundColor: colors.card,
  },
  buttonText: { color: colors.primary, fontWeight: '600' },
  primary: { backgroundColor: colors.primary, borderColor: colors.primary },
  primaryText: { color: '#fff', fontWeight: '600' },
  faded: { opacity: 0.55 },
  chipRow: { flexGrow: 0, flexShrink: 0 },
  chips: { gap: 8, paddingHorizontal: 14, paddingVertical: 6 },
  chip: { borderRadius: 18, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.card, paddingVertical: 8, paddingHorizontal: 14 },
  notice: { backgroundColor: '#fff4e6', borderRadius: 10, padding: 12, gap: 8 },
  loading: { padding: 24 },
  input: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: 10, padding: 12, fontSize: 16, color: colors.text },
});
