import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import { Store } from '../store/store';
import { Api, Backoff, SyncResult, SyncStatus, syncOnce } from './sync';

const PERIODIC_MS = 5 * 60_000;
const KEEP_SENT_MS = 7 * 24 * 3600_000;

export interface SyncInfo {
  status: SyncStatus | 'idle' | 'syncing';
  pending: number;
  lastSuccess: number | null;
}

/**
 * Runs uploads when the app starts, returns to the foreground, comes online, ends a
 * session, and every 5 minutes. Failures back off from 30 seconds up to 15 minutes.
 */
export class SyncManager {
  private readonly backoff = new Backoff();
  private nextAllowed = 0;
  private running = false;
  private timer: ReturnType<typeof setInterval> | null = null;
  private unsubs: Array<() => void> = [];
  private listeners = new Set<(info: SyncInfo) => void>();
  private info: SyncInfo = { status: 'idle', pending: 0, lastSuccess: null };

  constructor(
    private readonly store: Store,
    private readonly api: Api | null,
  ) {}

  start(): void {
    const net = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        void this.trigger();
      }
    });
    const app = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void this.trigger();
      }
    });
    this.unsubs = [net, () => app.remove()];
    this.timer = setInterval(() => void this.trigger(), PERIODIC_MS);
    void this.trigger();
  }

  stop(): void {
    this.unsubs.forEach((u) => u());
    this.unsubs = [];
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  subscribe(listener: (info: SyncInfo) => void): () => void {
    this.listeners.add(listener);
    listener(this.info);
    return () => this.listeners.delete(listener);
  }

  /** Try an upload now. `force` ignores the backoff delay (the "Sync now" button). */
  async trigger(force = false): Promise<SyncResult | null> {
    if (this.running || (!force && Date.now() < this.nextAllowed)) {
      return null;
    }
    this.running = true;
    this.publish({ status: 'syncing' });
    let result: SyncResult | null = null;
    try {
      result = await syncOnce(this.store, this.api);
      if (result.status === 'ok') {
        this.backoff.succeeded();
        this.nextAllowed = 0;
        await this.store.pruneSent(Date.now() - KEEP_SENT_MS);
        this.publish({ status: 'ok', lastSuccess: Date.now() });
      } else if (result.status === 'retry') {
        this.backoff.failed();
        this.nextAllowed = Date.now() + this.backoff.delayMs;
        this.publish({ status: 'retry' });
      } else {
        this.publish({ status: result.status });
      }
    } catch {
      this.backoff.failed();
      this.nextAllowed = Date.now() + this.backoff.delayMs;
      this.publish({ status: 'retry' });
    } finally {
      this.running = false;
    }
    return result;
  }

  private publish(patch: Partial<SyncInfo>): void {
    void this.store.pendingCount().then((pending) => {
      this.info = { ...this.info, ...patch, pending };
      this.listeners.forEach((l) => l(this.info));
    });
  }
}
