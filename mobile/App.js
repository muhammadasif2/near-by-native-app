import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LocationProvider } from './src/location';
import { PreferencesProvider } from './src/preferences';
import AddShopScreen from './src/screens/AddShopScreen';
import HelpScreen from './src/screens/HelpScreen';
import MyShopScreen from './src/screens/MyShopScreen';
import NearbyScreen from './src/screens/NearbyScreen';
import PlaceScreen from './src/screens/PlaceScreen';
import SearchScreen from './src/screens/SearchScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import { colors } from './src/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

// [route name, screen, tab label, icon, header title]
const TABS = [
  ['Nearby', NearbyScreen, 'Home', 'home', 'NearbyNow'],
  ['Search', SearchScreen, 'Search', 'search', 'Search'],
  ['Help', HelpScreen, 'Road help', 'construct', 'Road help'],
  ['My shop', MyShopScreen, 'My shop', 'storefront', 'My shop'],
  ['Settings', SettingsScreen, 'Settings', 'settings', 'Settings'],
];

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, primary: colors.primary, background: colors.background, text: colors.text, border: colors.border },
};

const Brand = () => (
  <View style={styles.brand}>
    <Image source={require('./assets/logo.png')} style={styles.logo} />
    <Text style={styles.name}>
      Nearby<Text style={{ color: colors.primary }}>Now</Text>
    </Text>
  </View>
);

// Our own arrow, so every screen opened from a tab has a clear way back.
const withBackArrow = ({ navigation }) => ({
  headerBackVisible: false,
  headerLeft: () => (
    <Pressable accessibilityRole="button" accessibilityLabel="Go back" onPress={navigation.goBack} hitSlop={12} style={styles.back}>
      <Ionicons name="arrow-back" size={24} color={colors.text} />
    </Pressable>
  ),
});

function Tabs() {
  return (
    <Tab.Navigator screenOptions={{ tabBarActiveTintColor: colors.primary, tabBarInactiveTintColor: colors.muted }}>
      {TABS.map(([name, component, label, icon, title]) => (
        <Tab.Screen
          key={name}
          name={name}
          component={component}
          options={{
            title,
            tabBarLabel: label,
            ...(name === 'Nearby' && { headerTitle: Brand, headerTitleAlign: 'left' }),
            tabBarIcon: ({ color, size, focused }) => (
              <Ionicons name={focused ? icon : `${icon}-outline`} color={color} size={size} />
            ),
          }}
        />
      ))}
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <PreferencesProvider>
        <LocationProvider>
          <NavigationContainer theme={theme}>
            <Stack.Navigator screenOptions={withBackArrow}>
              <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
              <Stack.Screen name="Place" component={PlaceScreen} options={{ title: 'Details' }} />
              <Stack.Screen name="AddShop" component={AddShopScreen} options={{ title: 'Add your shop' }} />
            </Stack.Navigator>
          </NavigationContainer>
        </LocationProvider>
      </PreferencesProvider>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  back: { paddingVertical: 4, paddingRight: 14 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  logo: { width: 32, height: 32 },
  name: { fontSize: 20, fontWeight: '800', color: colors.text },
});
