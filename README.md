# PeekNPaint

Vocabulary camera and colouring app. **Expo SDK 58**. One environment for local development, TestFlight, and Play internal testing.

The store name, the name under the icon, and the native Xcode/Gradle project are all **PeekNPaint**. Bundle id and Android package:

`au.com.sourcecode.peeknpaint`

`ios/` and `android/` are generated (Continuous Native Generation) and are not in git. `bun install` creates them, because this app does not run in Expo Go. `bun run prebuild` deletes and regenerates both.

## Setup

Install Bun, SOPS, and age. Xcode is required for iOS. Android Studio (or the Android SDK) is required for Android.

```bash
brew install bun sops age
```

Each machine needs an age private key. If `~/.config/sops/age/keys.txt` or `~/.config/age/key.txt` is missing:

```bash
mkdir -p ~/.config/sops/age
age-keygen -o ~/.config/sops/age/keys.txt
```

The command prints `age1…`. That public key has to be added to `.sops.yaml`, then someone who can already decrypt runs `bun run keys:rekey`. SSH to GitHub must be able to read the private repo `gamegapdash/peeknpaint-secrets`.

```bash
bun install
```

`bun install` installs dependencies from `bun.lock`, pulls secrets when `.env` or `certs/` is missing, then generates `ios/` and `android/`. Set `SKIP_PREBUILD=1` only when you intentionally want packages without the native projects.

Fastlane is only for store uploads:

```bash
bundle install
# or: bun run setup -- --bundle
```

Do not commit `.env`, `certs/`, `keys.txt`, `ios/`, or `android/`.

## Run

```bash
bun start
bun run ios            # simulator; generates ios/ if needed
bun run ios:device
bun run android
bun run prebuild       # regenerate both native projects
```

Local Debug signing uses your Apple team from `APPLE_TEAM_ID`. Store builds use the distribution certificate and a manual App Store profile.

## Release

Bump `APP_VERSION_NAME`, `APP_BUILD_NUMBER` (iOS, must increase every TestFlight upload), and `APP_VERSION_CODE` (Android, must increase every Play upload) in `.env`. Edit `fastlane/RELEASE_NOTES.txt`.

```bash
bun run dist
# or
bun run dist -- ios release
bun run dist -- android internal
```

| Lane                      | Result                                  |
| ------------------------- | --------------------------------------- |
| `ios release`             | IPA, then TestFlight                    |
| `ios build`               | IPA only (`ios/build/PeekNPaint.ipa`) |
| `ios upload`              | existing IPA to TestFlight              |
| `android release`         | APK, then Firebase App Distribution     |
| `android internal`        | AAB, then Play internal testing         |
| `android build`           | AAB only                                |
| `android apk`             | release APK for sideload                |
| `android upload_internal` | existing AAB to Play internal           |

TestFlight upload uses Fastlane’s current transporter and returns as soon as Apple accepts the IPA. The lane leaves “What to Test” unset on purpose: Fastlane waits for the build to appear in App Store Connect before it can write those notes, and that wait is what leaves the command sitting after a successful upload. Paste `fastlane/RELEASE_NOTES.txt` into TestFlight once the build shows up. Export compliance is answered in the app (`ITSAppUsesNonExemptEncryption`) and in the lane (`uses_non_exempt_encryption: false`). Processing continues in App Store Connect after the command finishes.

Set `TESTFLIGHT_SET_CHANGELOG=1` when you want Fastlane to wait for the build to appear and write the notes itself. The lane still stops before the rest of Apple’s processing.

`android release` uploads an APK to Firebase App Distribution. It needs `FIREBASE_SERVICE_ACCOUNT_JSON` and `FIREBASE_ANDROID_APP_ID` in `.env`. Testers are the group alias in `FIREBASE_DISTRIBUTION_GROUPS` (default `sc-internal`).

Play uploads go to the **internal** track. `PLAY_RELEASE_STATUS=draft` keeps them off review until you set `completed`.

Optional: `SLACK_WEBHOOK_URL` posts a short note after a successful upload.

## Certificates

Create a new key for this app. Do not copy QuickQuiz's API key, distribution certificate, or Play service account. The Android upload keystore in `certs/` is already a new key. Another machine runs `bun run keys:pull` after `keys:push`.

### 1. Private secrets repo

1. Create an empty **private** GitHub repo named `peeknpaint-secrets` under the `gamegapdash` org (or another org you can push to).
2. If the org or name differs, set `PICKANDPAINT_KEYS_REPO` in `.env` to the SSH URL, for example `git@github.com:ORG/peeknpaint-secrets.git`.
3. Confirm `ssh -T git@github.com` works for that account.

The repo should stay empty of plaintext. `bun run keys:push` writes only SOPS ciphertext.

### 2. App Store Connect API key

Used by Fastlane to create the provisioning profile and upload to TestFlight. No Apple ID password in the lane.

1. Open [App Store Connect → Users and Access → Integrations → App Store Connect API](https://appstoreconnect.apple.com/access/integrations/api).
2. **Team Keys** → **Generate API Key**. Access: **Admin**.
3. Name: `PeekNPaint Fastlane`.
4. Download `AuthKey_XXXXXXXXXX.p8`. Apple allows this download once. Save it as `certs/AuthKey_XXXXXXXXXX.p8`.
5. Copy **Key ID** and **Issuer ID** into `.env`:
   - `APP_STORE_CONNECT_KEY_ID`
   - `APP_STORE_CONNECT_ISSUER_ID`
   - `APP_STORE_CONNECT_KEY_PATH=certs/AuthKey_XXXXXXXXXX.p8`

### 3. Bundle id and the App Store app

1. [Certificates, Identifiers & Profiles → Identifiers](https://developer.apple.com/account/resources/identifiers/list) → **+** → App IDs → App → Explicit.
2. Description: `PeekNPaint`. Bundle ID: `au.com.sourcecode.peeknpaint`. Register.
3. [App Store Connect → Apps](https://appstoreconnect.apple.com/apps) → **+** → New App.
4. Platform iOS. Name **PeekNPaint**. Bundle ID `au.com.sourcecode.peeknpaint`. SKU `peeknpaint`.
5. App Information → Apple ID is a number. Put it in `.env` as `APP_STORE_CONNECT_APP_ID`.
6. Membership details shows the 10-character Team ID. Put it in `APPLE_TEAM_ID`. Put the Apple ID email in `APPLE_ID`.

### 4. Apple Distribution certificate

The archive is signed on this Mac. The `.p12` is what other machines import. Create one for PeekNPaint instead of exporting a certificate already used by another app.

1. [Certificates](https://developer.apple.com/account/resources/certificates/list) → **+** → **Apple Distribution** → Continue.
2. If Apple asks for a CSR: Keychain Access → Certificate Assistant → Request a Certificate From a Certificate Authority. Save the `.certSigningRequest`, upload it, then download the `.cer`.
3. Double-click the `.cer` so it lands in the login keychain.
4. Keychain Access → login → **My Certificates**. Find the new `Apple Distribution: …` certificate. Right-click → **Export** → save `certs/distribution.p12`. Set a password.
5. In `.env`:
   - `IOS_DISTRIBUTION_IDENTITY=` the exact name shown in My Certificates
   - `IOS_DISTRIBUTION_P12_PATH=certs/distribution.p12`
   - `IOS_DISTRIBUTION_P12_PASSWORD=` the export password
   - `IOS_PROFILE_NAME=PeekNPaint AppStore`

Apple limits how many Distribution certificates a team can hold. If creation is refused, revoke an unused certificate first. A new certificate on this same team still shows that team's name in Keychain.

The first `bun run dist` iOS archive asks Apple for the `PeekNPaint AppStore` profile (Fastlane `sigh`) and imports the `.p12` when that identity is not already in the keychain.

### 5. Android upload keystore

Already generated at `certs/pickandpaint-release.keystore`. The alias is `pickandpaint`. Passwords are in `certs/keystore.properties`. This is a new upload key, not QuickQuiz's. Losing it means you cannot update the Play app, so it belongs in the secrets repo.

Do not run `bun run keystore` again unless you intend to replace this key before the first Play upload.

### 6. Google Play app and service account

Create a new Google Cloud project and a new service account. Do not invite QuickQuiz's Play account.

1. [Play Console](https://play.google.com/console) → **Create app**. Name **PeekNPaint**. Package name `au.com.sourcecode.peeknpaint`.
2. Finish the dashboard declarations Play requires before any release (privacy policy, ads, content rating, target audience, data safety). Internal testing stays blocked until those are done.
3. Play Console → **Setup** → **API access**. Link a **new** Google Cloud project, not `quickquiz-48bf2`.
4. **Create service account**. Name it `peeknpaint-play-upload`.
5. In Google Cloud → that service account → **Keys** → **Add key** → JSON. Save it as `certs/google-play-service-account.json`.
6. Back in Play Console, grant that account **Release to testing tracks** (or Admin) on PeekNPaint.
7. `.env` already has `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON=certs/google-play-service-account.json`.

Play rejects an upload for a package it does not know.

### 7. Firebase App Distribution

Create one Firebase project for this app.

1. [Firebase Console](https://console.firebase.google.com/) → **Add project** (for example `peeknpaint`).
2. Add an Android app with package name `au.com.sourcecode.peeknpaint`. Copy the App ID (`1:…:android:…`).
3. Project settings → **Service accounts** → **Generate new private key**. Save the JSON as `certs/peeknpaint-firebase-adminsdk.json`.
4. App Distribution → **Testers & Groups** → create a group whose alias is `sc-internal`.
5. In `.env`, uncomment and set:
   - `FIREBASE_SERVICE_ACCOUNT_JSON=certs/peeknpaint-firebase-adminsdk.json`
   - `FIREBASE_ANDROID_APP_ID=` the App ID from step 2
6. Grant that service account **Firebase App Distribution Admin** (the generated admin SDK key usually already has it).

### 8. Store the secrets

From the app repo, with `.env` filled and `certs/` holding the `.p8`, `.p12`, keystore, `keystore.properties`, and Play JSON:

```bash
bun run keys:push
```

On another machine:

```bash
bun install
bun run keys:pull
```

After you add someone else’s `age1…` key to `.sops.yaml`:

```bash
bun run keys:rekey
```

## Project layout

```
app.config.ts          # PeekNPaint name, bundle id au.com.sourcecode.peeknpaint
fastlane/              # TestFlight, Firebase App Distribution, Play internal
plugins/               # signing + Android launcher label, reapplied on every prebuild
scripts/               # env, keys, prebuild, dist
certs/                 # local only, encrypted in the secrets repo
```

## License

Private — Source Code Pty Ltd.
