import { Api, ApiResponse, UploadBody } from './sync';

const TIMEOUT_MS = 15_000;

/**
 * HTTP client for the events API.
 * @returns null when no API URL is configured, which turns sync off.
 */
export function createApi(baseUrl: string, apiKey: string): Api | null {
  if (!baseUrl || !apiKey) {
    return null;
  }
  return {
    async postEvents(body: UploadBody): Promise<ApiResponse> {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
      try {
        const response = await fetch(`${baseUrl.replace(/\/+$/, '')}/v1/events`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey },
          body: JSON.stringify(body),
          signal: controller.signal,
        });
        return { status: response.status };
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
