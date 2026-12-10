# NearbyNow mobile app (React Native / Expo, JavaScript)

Screens: Nearby, Help (roadside), Search, My shop, place details with route, Add shop.
It has no data of its own: it calls the website's API, so the website must be running.

## Try it on an Android phone (development)

1. Phone and computer on the same Wi-Fi. Install **Expo Go** from Google Play.
2. Terminal 1 (website and API): `cd NearBy && nvm use && npm run db:local start && npm run dev`
3. Terminal 2 (app): `cd NearBy/mobile && nvm use && npx expo start`
4. Scan the QR code with Expo Go.

The app uses Expo SDK 58, so Expo Go must be the SDK 58 version. After changing packages, restart with `npx expo start -c`.

## Publish on Google Play

1. **Host the website** on an https address with PostgreSQL/PostGIS (see `docs/`). The app cannot use
   your computer once published. Set the support email in the admin settings (`support_email`), which
   adds "Report this listing" to the app.
2. **Accounts:** an Expo account (expo.dev) and a Google Play developer account (US$25 once).
3. **App id:** `com.nearbynow.app` in `app.config.js`. It cannot change after the first upload.
   Replace the icons in `assets/` with your own.
4. **Maps:** with the free OpenStreetMap data (default) maps work without any key. OpenStreetMap's
   public tile server is for light use only; a popular app needs a paid or self-hosted tile service.
   If the website uses Google Places (`PLACES_PROVIDER=google`), enable "Maps SDK for Android" and set
   `GOOGLE_MAPS_ANDROID_KEY` (restricted to your package name and the SHA-1 from Play Console > App
   integrity); without it the app shows lists but no maps.
5. **Commit the project to git**, then from `mobile/`:

```
npm install --global eas-cli
eas login
eas init
eas env:set --name EXPO_PUBLIC_API_URL --value https://YOUR-DOMAIN --environment production --visibility plaintext
eas build --platform android --profile production
```

   `eas init` may ask you to add the project id to `app.config.js` (`extra.eas.projectId`) by hand.
   For a test APK, set the same variables for `preview` and use `--profile preview`.
6. **Play Console:** create the app, upload the `.aab`, fill in the store listing, content rating, data
   safety form (location, and phone numbers of listed shops) and privacy policy URL
   (`https://YOUR-DOMAIN/privacy`, which needs a review: it is still a draft).
7. **Testing rule:** personal accounts created after 13 November 2023 need a closed test with at least
   12 testers for 14 days in a row before the app can go public.
