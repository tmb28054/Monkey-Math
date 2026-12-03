import { OutboxEvent, Store } from '../store/store';

export const BATCH_SIZE = 100;
const BASE_DELAY_MS = 30_000;
const MAX_DELAY_MS = 15 * 60_000;

export interface UploadBody {
  installId: string;
  profile: { id: string; nickname: string; avatar: string };
  events: Record<string, unknown>[];
}

export interface ApiResponse {
  status: number;
}

/** Sends one batch. Throws when the network is unreachable. */
export interface Api {
  postEvents(body: UploadBody): Promise<ApiResponse>;
}

export type SyncStatus =
  /** Nothing waiting, or everything was sent. */
  | 'ok'
  /** Network or server trouble. Try again later. */
  | 'retry'
  /** The API refused our key. Retrying will not help until the app is updated. */
  | 'blocked'
  /** Sync is turned off because no API is configured. */
  | 'disabled';

export interface SyncResult {
  status: SyncStatus;
  sent: number;
  /** Events the server rejected as malformed. They are dropped so they cannot block the queue. */
  dropped: number;
}

/** Delay before the next try: 30 s, doubling, up to 15 minutes. */
export class Backoff {
  private failures = 0;

  get delayMs(): number {
    return Math.min(BASE_DELAY_MS * 2 ** Math.max(0, this.failures - 1), MAX_DELAY_MS);
  }

  failed(): void {
    this.failures += 1;
  }

  succeeded(): void {
    this.failures = 0;
  }

  get failureCount(): number {
    return this.failures;
  }
}

function groupFirstProfile(events: OutboxEvent[]): OutboxEvent[] {
  const first = events[0];
  return first ? events.filter((e) => e.profileId === first.profileId) : [];
}

/** Upload everything waiting in the outbox, one profile batch at a time. */
export async function syncOnce(store: Store, api: Api | null): Promise<SyncResult> {
  if (!api) {
    return { status: 'disabled', sent: 0, dropped: 0 };
  }
  const installId = await store.installId();
  let sent = 0;
  let dropped = 0;
  for (;;) {
    const pending = await store.pendingEvents(BATCH_SIZE);
    if (pending.length === 0) {
      return { status: 'ok', sent, dropped };
    }
    const batch = groupFirstProfile(pending);
    const profile = await store.profileForUpload((batch[0] as OutboxEvent).profileId);
    if (!profile) {
      // The profile row is gone. Nothing valid to send for it.
      await store.markSent(batch.map((e) => e.eventId));
      dropped += batch.length;
      continue;
    }
    let status: number;
    try {
      ({ status } = await api.postEvents({
        installId,
        profile: { id: profile.id, nickname: profile.nickname, avatar: profile.avatar },
        events: batch.map((e) => e.payload),
      }));
    } catch {
      return { status: 'retry', sent, dropped };
    }
    if (status === 200) {
      await store.markSent(batch.map((e) => e.eventId));
      sent += batch.length;
    } else if (status === 400 || status === 413) {
      await store.markSent(batch.map((e) => e.eventId));
      dropped += batch.length;
    } else if (status === 401 || status === 403) {
      return { status: 'blocked', sent, dropped };
    } else {
      return { status: 'retry', sent, dropped };
    }
  }
}
