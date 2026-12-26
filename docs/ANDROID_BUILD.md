# Building and installing

Needs Node 24, JDK 17 and the Android SDK (`ANDROID_HOME` set). PowerShell:

```powershell
cd mobile
npm install
npm test
npm run typecheck
npm run lint
```

## Local APK

```powershell
npx expo prebuild --platform android
cd android
.\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a
```

Output: `mobile/android/app/build/outputs/apk/release/app-release.apk`.

This build is signed with the Android debug key. That is fine for your own phone, but an APK
signed with a different key (for example from EAS) will not install over it: you would have to
uninstall first, which deletes the data.

### Windows path length

In this folder (`D:\Projects\NutriTrack AI`) the C++ build fails with `ninja: error: mkdir(...)`
because object paths pass 260 characters. What works: copy `mobile` (without `node_modules` and
`android`) to `D:\nt`, run `npm ci` and `expo prebuild` there, append this to
`D:\nt\android\app\build.gradle`, then run Gradle:

```groovy
android { externalNativeBuild { cmake { buildStagingDirectory "D:/c" } } }
```

`expo prebuild` rewrites `build.gradle`, so add that line again after every prebuild. Always launch
the APK once (an emulator needs an `x86_64` build) before handing it out: a missing runtime
package passes the tests, type check and build.

## Cloud APK (EAS)

```powershell
npx eas-cli@latest build --platform android --profile preview
```

Needs an Expo account. Not tried yet.

## Install on the phone

Copy the APK to the phone and open it, allowing "install unknown apps" when asked. Or enable
USB debugging, connect the phone and run:

```powershell
adb install -r app\build\outputs\apk\release\app-release.apk
```
