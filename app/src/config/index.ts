/**
 * API settings written by `python scripts/deploy.py` into ./generated.ts (git-ignored).
 * Without that file the app still works. It just does not upload anything.
 *
 * The API key ships inside the app, so it is not a secret. The API only accepts
 * quiz events and is rate limited by its usage plan.
 */
interface ApiConfig {
  API_URL: string;
  API_KEY: string;
}

function load(): ApiConfig {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('./generated') as ApiConfig;
  } catch {
    return { API_URL: '', API_KEY: '' };
  }
}

export const config: ApiConfig = load();
