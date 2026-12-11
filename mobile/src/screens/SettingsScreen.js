import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { Image, Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { SEARCH_RADIUS_KM } from '../../../src/lib/constants';
import { SITE_URL } from '../api';
import { Chip, open, styles } from '../components/ui';
import { useApi } from '../hooks';
import { useLocation } from '../location';
import { usePreferences } from '../preferences';
import { colors } from '../theme';

const LOCATION_STATUS = {
  locating: 'Finding you…',
  ready: 'On',
  denied: 'Permission is off',
  unavailable: 'Could not read your location',
};

function Row({ icon, title, value, onPress, children }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      style={({ pressed }) => [local.row, pressed && styles.faded]}
    >
      <View style={local.icon}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={styles.grow}>
        <Text style={styles.text}>{title}</Text>
        {value ? <Text style={styles.muted}>{value}</Text> : null}
      </View>
      {children ?? (onPress && <Ionicons name="chevron-forward" size={18} color={colors.muted} />)}
    </Pressable>
  );
}

function Section({ title, children }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={local.section}>{title}</Text>
      <View style={local.group}>{children}</View>
    </View>
  );
}

export default function SettingsScreen({ navigation }) {
  const { status, locate } = useLocation();
  const { radiusKm, showMap, save } = usePreferences();
  const config = useApi('/config');
  const supportEmail = config.data?.support_email;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={local.content}>
      <View style={local.brand}>
        <Image source={require('../../assets/logo.png')} style={local.logo} />
        <Text style={styles.heading}>NearbyNow</Text>
        <Text style={styles.muted}>Places and road help around you</Text>
      </View>

      <Section title="SEARCH">
        <View style={local.block}>
          <Text style={styles.text}>Search distance</Text>
          <View style={styles.wrap}>
            {SEARCH_RADIUS_KM.map((km) => (
              <Chip key={km} title={`${km} km`} selected={km === radiusKm} onPress={() => save({ radiusKm: km })} />
            ))}
          </View>
        </View>
        <Row icon="map" title="Show map on Home">
          <Switch value={showMap} onValueChange={(value) => save({ showMap: value })} trackColor={{ true: colors.primary }} />
        </Row>
      </Section>

      <Section title="LOCATION">
        <Row icon="navigate" title="Refresh my location" value={LOCATION_STATUS[status]} onPress={locate} />
        <Row icon="lock-closed" title="Location permission" value="Open phone settings" onPress={() => Linking.openSettings()} />
      </Section>

      <Section title="BUSINESS">
        <Row icon="add-circle" title="Add your shop (free)" onPress={() => navigation.navigate('AddShop')} />
      </Section>

      <Section title="ABOUT">
        <Row icon="information-circle" title="About NearbyNow" onPress={() => open(`${SITE_URL}/about`)} />
        <Row icon="shield-checkmark" title="Privacy policy" onPress={() => open(`${SITE_URL}/privacy`)} />
        {supportEmail ? (
          <Row icon="mail" title="Contact support" value={supportEmail} onPress={() => open(`mailto:${supportEmail}`)} />
        ) : null}
        <Row icon="phone-portrait" title="Version" value={Constants.expoConfig?.version} />
      </Section>
    </ScrollView>
  );
}

const local = StyleSheet.create({
  content: { padding: 14, gap: 18, paddingBottom: 28 },
  brand: { alignItems: 'center', gap: 4, paddingVertical: 6 },
  logo: { width: 76, height: 76, marginBottom: 4 },
  section: { color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 0.8, paddingHorizontal: 4 },
  group: { backgroundColor: colors.card, borderRadius: 14, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' },
  block: { padding: 14, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  icon: { width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: '#e7f0ff' },
});
