# Building

## One-time setup

Python tools use the virtual environment at `/Users/topazb/python/py314/`:

```bash
source /Users/topazb/python/py314/bin/activate
pip install -e ".[test]"
cd app && npm install
```

## Build the Fire tablet APK

Needs JDK 17+, the Android SDK (`ANDROID_HOME`), Node 20+.

```bash
python scripts/build_apk.py       # writes dist/monkey-knows-math.apk
python scripts/build_apk.py --install   # also installs over adb
```

The script stops with a clear message if Java or the Android SDK is missing. The release APK is signed with Expo's debug key, which is fine for sideloading but not for the Amazon Appstore.

## Release build for the Amazon Appstore

1. **Once:** create the upload key.

   ```bash
   export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"
   python scripts/release_key.py create
   ```

   The key and its password are written to `~/.monkeymath/` (never into the repo).
   **Back up that folder** (for example to a password manager or an encrypted drive).
   Every Appstore update must be signed with this exact key. `python scripts/release_key.py show`
   prints its location and SHA-256 fingerprint.

2. **Each release:** commit first, then build.

   ```bash
   python scripts/build_apk.py --release
   ```

   This writes `dist/monkey-knows-math-release.aab` and `dist/monkey-knows-math-release.apk`, signed
   with the upload key. The Android version code is the commit count, so each release
   must come from a newer commit than the last one uploaded. The version name comes
   from `app/app.json` (`expo.version`).

3. Upload the AAB using `docs/store-listing.md`.

The signing is added to the generated Android project by
`app/plugins/withReleaseSigning.js`. Without `--release` the build is still signed with
the debug key, so sideloaded updates keep working on tablets that have the debug build.
An Appstore copy and a sideloaded copy cannot update each other, because their keys differ.

## Upload key backup

The upload key is backed up to a private S3 bucket in the owner's AWS account
(profile `botthouse`): `monkey-math-upload-key-<account-id>`, under `monkeymath/`.
The bucket blocks all public access, encrypts with KMS, keeps every version, and only
allows HTTPS.

Back up again after any change to `~/.monkeymath/`:

```bash
aws s3 cp ~/.monkeymath/ s3://monkey-math-upload-key-<account-id>/monkeymath/ --recursive --profile botthouse
```

Restore on a new Mac:

```bash
mkdir -m 700 ~/.monkeymath
aws s3 cp s3://monkey-math-upload-key-<account-id>/monkeymath/ ~/.monkeymath/ --recursive --profile botthouse
chmod 600 ~/.monkeymath/*
python scripts/release_key.py show   # fingerprint must be 23:8C:15:A5:…:9E:A8
```

## Icons and sounds

```bash
python scripts/make_icons.py    # app icon, adaptive icon, splash, favicon, store icons
python scripts/make_sounds.py   # sound effects
```

Icons are drawn from the same monkey and banana as the app and need ImageMagick.

## Install on a Fire tablet

1. On the tablet: Settings, Device Options, tap "Serial Number" 7 times if Developer Options is hidden, then enable ADB debugging. Also allow installs from unknown sources.
2. Connect with USB (or `adb connect <tablet-ip>:5555`).
3. `adb install -r dist/monkey-knows-math.apk`

## Run on a computer while developing

```bash
cd app
npx expo start
```

Open it in Expo Go on an Android phone, or in an emulator. Text-to-speech and sound depend on the device. Expo Go needs your computer's network for development only. The released APK has no internet permission.

## Tests and checks

```bash
cd app && npm test                             # type check, then logic and screen tests; coverage must be 100%
python -m pytest                               # build scripts, coverage must be 100%
pylint scripts/*.py tests/*.py && bandit -r scripts
cd app && CI=1 npx expo export --platform android --output-dir ../trash/export   # bundle check
```
