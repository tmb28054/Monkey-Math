/**
 * Expo config plugin: sign release builds with the Monkey Knows Math upload key and
 * take the Android version code from the build.
 *
 * `expo prebuild` regenerates the android folder, so these changes are applied
 * to app/build.gradle every time. The key itself never enters the repo: Gradle
 * reads its location and passwords from environment variables that
 * scripts/build_apk.py sets for `--release` builds.
 *
 *   MONKEYMATH_STORE_FILE, MONKEYMATH_STORE_PASSWORD,
 *   MONKEYMATH_KEY_ALIAS, MONKEYMATH_KEY_PASSWORD   the upload key
 *   MONKEYMATH_VERSION_CODE                         Android versionCode
 *
 * Without those variables the build is signed with the debug key as before,
 * which keeps sideloaded updates working on the family tablets.
 */
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// monkeymath-release-signing';

const RELEASE_CONFIG = `
        ${MARKER}
        release {
            if (System.getenv('MONKEYMATH_STORE_FILE')) {
                storeFile file(System.getenv('MONKEYMATH_STORE_FILE'))
                storePassword System.getenv('MONKEYMATH_STORE_PASSWORD')
                keyAlias System.getenv('MONKEYMATH_KEY_ALIAS')
                keyPassword System.getenv('MONKEYMATH_KEY_PASSWORD')
            }
        }`;

const RELEASE_SIGNING =
  "signingConfig System.getenv('MONKEYMATH_STORE_FILE') ? signingConfigs.release : signingConfigs.debug";

const VERSION_CODE = "versionCode((System.getenv('MONKEYMATH_VERSION_CODE') ?: '1').toInteger())";

/**
 * Add the release signing config and the version code to build.gradle text.
 * Running it twice changes nothing.
 * @throws Error when the file does not look like the Expo template.
 */
function applyReleaseSigning(gradle) {
  if (gradle.includes(MARKER)) {
    return gradle;
  }
  const steps = [
    ['signingConfigs {', (text) => text.replace('signingConfigs {', `signingConfigs {${RELEASE_CONFIG}`)],
    [
      /release \{\s*\n(\s*\/\/[^\n]*\n)*\s*signingConfig signingConfigs\.debug/,
      (text) =>
        text.replace(/(release \{\s*\n(?:\s*\/\/[^\n]*\n)*\s*)signingConfig signingConfigs\.debug/, `$1${RELEASE_SIGNING}`),
    ],
    [/versionCode \d+/, (text) => text.replace(/versionCode \d+/, VERSION_CODE)],
  ];
  return steps.reduce((text, [anchor, change]) => {
    const found = typeof anchor === 'string' ? text.includes(anchor) : anchor.test(text);
    if (!found) {
      throw new Error(`withReleaseSigning: build.gradle has no ${anchor}`);
    }
    return change(text);
  }, gradle);
}

function withReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    mod.modResults.contents = applyReleaseSigning(mod.modResults.contents);
    return mod;
  });
}

module.exports = withReleaseSigning;
module.exports.applyReleaseSigning = applyReleaseSigning;
module.exports.MARKER = MARKER;
