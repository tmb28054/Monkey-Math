import { readFileSync } from 'fs';
import { join } from 'path';
import { CONTACT_EMAIL, PRIVACY_SECTIONS, privacyMarkdown } from '../src/privacy';

const ROOT = join(__dirname, '..', '..');

function readJson(path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(ROOT, path), 'utf8')) as Record<string, unknown>;
}

describe('privacy policy', () => {
  it('docs/privacy-policy.md matches the text shown in the app', () => {
    const doc = readFileSync(join(ROOT, 'docs', 'privacy-policy.md'), 'utf8');
    expect(doc).toBe(privacyMarkdown());
  });

  it('covers what is collected, children, deletion and contact', () => {
    const headings = PRIVACY_SECTIONS.map((s) => s.heading);
    for (const needed of ['Summary', 'What the app saves on the tablet', 'Children', 'Deleting information', 'Contact']) {
      expect(headings).toContain(needed);
    }
    expect(privacyMarkdown()).toContain(CONTACT_EMAIL);
  });
});

describe('the app stays offline', () => {
  it('blocks network permissions on Android', () => {
    const expo = readJson('app/app.json').expo as { android: { permissions: string[]; blockedPermissions: string[] } };
    expect(expo.android.permissions).toEqual([]);
    expect(expo.android.blockedPermissions).toEqual(
      expect.arrayContaining([
        'android.permission.INTERNET',
        'android.permission.ACCESS_NETWORK_STATE',
        'android.permission.RECORD_AUDIO',
      ]),
    );
  });

  it('does not ask expo-audio for the microphone or background playback', () => {
    const expo = readJson('app/app.json').expo as { plugins: unknown[] };
    expect(expo.plugins).toContainEqual(['expo-audio', { microphonePermission: false, enableBackgroundPlayback: false }]);
  });

  it('has no network library', () => {
    const pkg = readJson('app/package.json') as { dependencies: Record<string, string> };
    expect(Object.keys(pkg.dependencies)).not.toContain('@react-native-community/netinfo');
  });

  it('has no network calls in the app code', () => {
    const { execSync } = require('child_process') as typeof import('child_process');
    const hits = execSync(
      "grep -rlE 'fetch\\(|XMLHttpRequest|WebSocket|netinfo|x-api-key' src App.tsx || true",
      { cwd: join(ROOT, 'app'), encoding: 'utf8' },
    ).trim();
    expect(hits).toBe('');
  });
});
