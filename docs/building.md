# Building and deploying

## One-time setup

Python tools use the virtual environment at `/Users/topazb/python/py314/`:

```bash
source /Users/topazb/python/py314/bin/activate
pip install -e "backend[test]"
cd app && npm install
```

## Deploy the backend (AWS)

Nothing is deployed until you run this. It uses the `botthouse` profile in `us-east-1`.

```bash
python scripts/deploy.py --alarm-email you@example.com
```

The script:

1. Zips `backend/src` (the zip is the same bytes for the same code).
2. Creates a private, encrypted artifacts bucket if needed and uploads the zip.
3. Creates or updates the `monkey-math` CloudFormation stack.
4. Reads the API URL and API key and writes `app/src/config/generated.ts` (git-ignored).

Resources created: DynamoDB table (kept if the stack is deleted), Lambda, API Gateway with a usage plan and API key, CloudWatch log group, dashboard, two alarms and an SNS topic. The dashboard URL is printed at the end.

Check cost before the first deploy. CloudWatch bills each custom metric. Each child uses 7 metrics (see `design.md` section 5.3).

## Build the Fire tablet APK

Needs JDK 17+, the Android SDK (`ANDROID_HOME`), Node 20+.

```bash
python scripts/deploy.py          # first, so the app knows the API URL and key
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

Open it in Expo Go on an Android phone, or in an emulator. Text-to-speech and sound depend on the device.

## Tests and checks

```bash
cd app && npm test && npx tsc --noEmit         # app logic, 144 tests
cd backend && python -m pytest                 # backend and scripts, coverage 99%
cd backend && pylint src/*.py ../scripts/*.py tests/*.py
cd backend && bandit -r src ../scripts
cd backend && cfn-lint template.yaml && yamllint template.yaml
cd app && CI=1 npx expo export --platform android --output-dir ../trash/export   # bundle check
```
