# Building

## One-time setup

Python tools use the virtual environment at `/Users/topazb/python/py314/`:

```bash
source /Users/topazb/python/py314/bin/activate
pip install -e "backend[test]"
cd app && npm install
```

## Backend (no longer used)

Since 2026-12-05 the app keeps everything on the tablet and does not use the internet. The `backend/` folder and `scripts/deploy.py` belong to the reporting in version 0.1.0 and are not part of the app build.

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
cd app && npm test && npx tsc --noEmit         # app logic, 144 tests
cd backend && python -m pytest                 # backend and scripts, coverage 99%
cd backend && pylint src/*.py ../scripts/*.py tests/*.py
cd backend && bandit -r src ../scripts
cd backend && cfn-lint template.yaml && yamllint template.yaml
cd app && CI=1 npx expo export --platform android --output-dir ../trash/export   # bundle check
```
