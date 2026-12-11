const mapsKey = process.env.GOOGLE_MAPS_ANDROID_KEY;
const apiUrl = process.env.EXPO_PUBLIC_API_URL;

// A store build that cannot reach the server would be useless, so fail early.
if (process.env.EAS_BUILD_PROFILE && !apiUrl?.startsWith('https://')) {
  throw new Error('Set EXPO_PUBLIC_API_URL to your https website address before building.');
}

export default {
  name: 'NearbyNow',
  slug: 'nearbynow',
  // A phone app only: the website in the parent folder is the web version.
  platforms: ['android', 'ios'],
  version: '1.0.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.nearbynow.app',
  },
  android: {
    // Permanent once published to Google Play. Change it before the first upload if you want another.
    package: 'com.nearbynow.app',
    adaptiveIcon: {
      backgroundColor: '#0b63e5',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    blockedPermissions: ['android.permission.ACCESS_BACKGROUND_LOCATION'],
  },
  plugins: [
    ['expo-splash-screen', { backgroundColor: '#ffffff', image: './assets/splash-icon.png', imageWidth: 180 }],
    'expo-secure-store',
    ['expo-location', { locationWhenInUsePermission: 'NearbyNow uses your location to find places and help near you.' }],
    ...(mapsKey ? [['react-native-maps', { androidGoogleMapsApiKey: mapsKey }]] : []),
  ],
  extra: { hasMapsKey: Boolean(mapsKey) },
};
