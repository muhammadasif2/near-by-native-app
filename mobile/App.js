import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LocationProvider } from './src/location';
import AddShopScreen from './src/screens/AddShopScreen';
import HelpScreen from './src/screens/HelpScreen';
import MyShopScreen from './src/screens/MyShopScreen';
import NearbyScreen from './src/screens/NearbyScreen';
import PlaceScreen from './src/screens/PlaceScreen';
import SearchScreen from './src/screens/SearchScreen';
import { colors } from './src/theme';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const TABS = [
  ['Nearby', NearbyScreen, 'location'],
  ['Help', HelpScreen, 'construct'],
  ['Search', SearchScreen, 'search'],
  ['My shop', MyShopScreen, 'storefront'],
];

function Tabs() {
  return (
    <Tab.Navigator screenOptions={{ tabBarActiveTintColor: colors.primary }}>
      {TABS.map(([name, component, icon]) => (
        <Tab.Screen
          key={name}
          name={name}
          component={component}
          options={{ tabBarIcon: ({ color, size }) => <Ionicons name={icon} color={color} size={size} /> }}
        />
      ))}
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <LocationProvider>
        <NavigationContainer>
          <Stack.Navigator>
            <Stack.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
            <Stack.Screen name="Place" component={PlaceScreen} options={{ title: 'Details' }} />
            <Stack.Screen name="AddShop" component={AddShopScreen} options={{ title: 'Add your shop' }} />
          </Stack.Navigator>
        </NavigationContainer>
      </LocationProvider>
      <StatusBar style="dark" />
    </SafeAreaProvider>
  );
}
