# Habits (mobile)

A phone-first habit tracker built with Expo and React Native. It is the native rewrite of the web app in
`../app`, which is kept as reference. English and Gregorian by default; Persian (right-to-left) and the
Jalali calendar are settings. Everything is stored on the device. There is no account or server.

- [Architecture and data](docs/ARCHITECTURE.md)
- [Design system](docs/DESIGN.md)

## Requirements

- Node.js and npm.
- Android SDK (platform-tools for `adb`) to run on a device.
- A development build on the phone. The app uses native modules, so Expo Go is not enough.
- iOS has not been built or tested.

## Run with live reload

```bash
npm install
npm run dev:usb    # phone on USB with USB debugging enabled
npm run dev:wifi   # or: phone on the same network
```

`dev:usb` (`scripts/dev-usb.js`) looks for `adb` under `ANDROID_HOME` (or the default SDK folder),
forwards port 8081 and starts Metro for the development client.

JavaScript changes reload on their own. Rebuild and reinstall the development build only when native
dependencies or `app.json` change.

## Build the APK

```bash
npx expo prebuild --platform android
cd android
./gradlew assembleDebug -PreactNativeArchitectures=arm64-v8a    # development build
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a  # standalone build
```

`android/` and `ios/` are generated and git-ignored: configure native behaviour in `app.json`, never by
hand. Signing for a store is not set up.

On Windows the native build can fail on paths longer than 260 characters. Enable long paths, use a recent
Ninja (1.12 or newer), and keep the project in a short folder.

## Checks

```bash
npm run typecheck
```

There are no automated tests or lint setup yet.
