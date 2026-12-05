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
python scripts/build_apk.py       # writes dist/monkey-math.apk
python scripts/build_apk.py --install   # also installs over adb
```

The script stops with a clear message if Java or the Android SDK is missing. The release APK is signed with Expo's debug key, which is fine for sideloading but not for the Amazon Appstore.

## Install on a Fire tablet

1. On the tablet: Settings, Device Options, tap "Serial Number" 7 times if Developer Options is hidden, then enable ADB debugging. Also allow installs from unknown sources.
2. Connect with USB (or `adb connect <tablet-ip>:5555`).
3. `adb install -r dist/monkey-math.apk`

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
