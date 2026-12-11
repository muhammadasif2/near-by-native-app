# NearbyNow ko live karne ki guide

## Pehle samajh lein

Play Store par sirf **app** jati hai. Data (jagahein, shops) **server** par rehta hai, aur app internet se mangti
hai. Isliye do cheezein live karni hoti hain:

| Cheez | Kahan | Kharcha |
|---|---|---|
| Website + API | Vercel (Hobby plan) | Free, lekin sirf **zaati / non-commercial** istemal |
| Database | Neon (Free plan, 1 GB; hamara data taqreeban 100 MB) | Free, card nahi chahiye |
| Android build | Expo EAS (Free plan, mehdood builds) | Free |
| Google Play account | play.google.com/console | **US$25, ek martaba**. Free nahi |

App se paise kamane lagen (ads, shops se fees) to Vercel ka paid plan ya koi aur hosting leni hogi.

Passwords, API keys aur connection strings **chat mein ya git mein na daalein**.

## Step 1: Database (Neon)

1. [neon.com](https://neon.com) par account banayein (GitHub se ho sakta hai).
2. Naya project, region **Singapore** (Pakistan ke qareeb).
3. **Connect** se do strings copy karein: **Direct** (pooling off) aur **Pooled** (pooling on).
4. Project folder mein:
   ```bash
   cp infrastructure/deploy/env.example .env.deploy
   ```
5. `.env.deploy` kholein aur bharein: Direct string, admin email, **naya** admin password, aur support email
   (ye sab ko privacy page par nazar aayegi).
6. Tables, categories, admin aur 2 lakh+ jagahein daalein (kuch minute lagenge):
   ```bash
   nvm use && npm run deploy:database
   ```

## Step 2: Code GitHub par

```bash
git add -A && git commit -m "Open places data, new app design and deploy setup"
```
```bash
git push origin HEAD
```

`.env` files git mein nahi jaatin.

## Step 3: Website (Vercel)

1. [vercel.com](https://vercel.com) par GitHub se sign in karein, **Add New → Project**, apna repo chunein.
2. **Production Branch** wo rakhein jis par code hai (abhi `near-by-app`): ya to `main` mein merge karein, ya
   Settings → Git mein branch badlein.
3. **Environment Variables**:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | Neon ki **Pooled** string |
   | `JWT_SECRET` | `openssl rand -hex 32` ka naya output |
   | `PLACES_PROVIDER` | `osm` |
   | `PROVIDER_USER_AGENT` | `NearbyNow/1.0 (aap-ki-support-email)` |

4. **Deploy**. Phir check karein:
   - `https://AAP-KA-PROJECT.vercel.app/api/v1/config` par text aaye
   - `/privacy` par support email nazar aaye
   - phone ke browser mein home page par qareebi jagahein aayen

## Step 4: Test APK (apne phone par)

`mobile/` folder se. `YOUR-DOMAIN` ki jagah Vercel wala address likhein.

```bash
cd mobile && nvm use && npx eas-cli@latest login
```
```bash
npx eas-cli@latest init
```

`app.config.js` dynamic hai, isliye `init` project id dikha kar use haath se daalne ko keh sakta hai:
`extra: { hasMapsKey: Boolean(mapsKey), eas: { projectId: '...' } }`.

```bash
npx eas-cli@latest env:set --name EXPO_PUBLIC_API_URL --value https://YOUR-DOMAIN --environment preview --visibility plaintext
```
```bash
npx eas-cli@latest build --platform android --profile preview
```

Pehli dafa "Generate new keystore" par **Yes** karein. Build ke baad link se APK phone par install kar ke sab
kuch check karein: location, categories, search, detail, route, WhatsApp, shop add aur remove, Settings.

App ka id `com.nearbynow.app` hai. Pehli upload ke baad ye **kabhi nahi badalta**.

## Step 5: Play Store wali build

```bash
npx eas-cli@latest env:set --name EXPO_PUBLIC_API_URL --value https://YOUR-DOMAIN --environment production --visibility plaintext
```
```bash
npx eas-cli@latest build --platform android --profile production
```

Is se `.aab` file milti hai.

## Step 6: Play Console

1. [play.google.com/console](https://play.google.com/console) par account banayein: US$25, umar 18+, shanakhti card
   aur apne naam ka bank card manga ja sakta hai (prepaid card nahi chalta). Personal account par Android phone
   se Play Console app mein tasdeeq bhi hoti hai.
2. **Create app** → naam `NearbyNow`, App, Free.
3. **Store listing**
   - Short description: `Find nearby places and roadside help in Pakistan.`
   - Full description:
     > NearbyNow shows petrol pumps, restaurants, hotels, banks, pharmacies, mosques and more around you.
     > Stuck on the road? Find puncture, breakdown, battery and fuel helpers and contact them on WhatsApp.
     > Shop owners can list their shop free, without an account.
     > Place details come from open map data and may be incomplete or out of date.
   - Icon: `mobile/store/play-icon-512.png`
   - Feature graphic: `mobile/store/feature-graphic-1024x500.png`
   - Phone screenshots: kam az kam 2, apne phone se lein
4. **App content**
   - Privacy policy: `https://YOUR-DOMAIN/privacy`
   - Ads: No
   - App access: All functionality available without sign in
   - Content rating: sawalnama bharein (users public shop listing bana sakte hain, sach likhein)
   - Data safety:
     - Location (precise): collected, app functionality ke liye, store nahi hoti (ephemeral)
     - Name aur phone number (sirf shop add karne wale ka): collected, public dikhta hai, optional
     - Data encrypted in transit: Yes
     - Deletion: shop "My shop" se hata sakte hain, ya support email par likhein
5. **Testing → Closed testing**: `.aab` upload karein, **12 testers** add karein. Naye personal account ke liye
   unhein **musalsal 14 din** opted-in rehna lazmi hai.
6. Phir **Apply for production**. Review aam taur par 7 din tak leta hai.

## Live hone ke baad

- **Reports dekhein:** support email, aur admin panel `https://YOUR-DOMAIN/admin`. Shop ka phone number verify nahi
  hota, isliye fake listings hata dein.
- **Data update:** har kuch mahine README ke "Overture Maps" steps, phir `npm run deploy:database`.
- **Map servers:** OpenStreetMap ki public servers (data, map tasveerein, route) halke istemal ke liye hain aur
  kabhi band ho jati hain. Users barhen to paid ya apni service lagani hogi.
- **Website par account register / password reset** ke liye `SMTP_URL` chahiye. Mobile app ko account nahi chahiye.
- Privacy policy kisi vakeel se check nahi hui.
