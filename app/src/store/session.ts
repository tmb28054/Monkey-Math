import { Store } from './store';

/** Idle gaps longer than this add only this much to active time. */
export const MAX_GAP_MS = 120_000;
/** Time in the background after which a session is over. */
export const BACKGROUND_END_MS = 60_000;
/** Write the open-session record at most this often. */
const PERSIST_EVERY_MS = 5_000;

interface OpenSession {
  sessionId: string;
  profileId: string;
  startedAt: number;
  lastActivity: number;
  activeMs: number;
}

const OPEN_KEY = 'open_session';

/** Counts active time for one session. Each gap between touches is capped. */
export class ActivityTimer {
  private last: number;
  private active = 0;

  constructor(startMs: number) {
    this.last = startMs;
  }

  touch(nowMs: number): void {
    const gap = Math.max(0, nowMs - this.last);
    this.active += Math.min(gap, MAX_GAP_MS);
    this.last = Math.max(this.last, nowMs);
  }

  /** Restart the idle clock without adding the time since the last touch. */
  resume(nowMs: number): void {
    this.last = Math.max(this.last, nowMs);
  }

  get activeMs(): number {
    return this.active;
  }

  get lastActivity(): number {
    return this.last;
  }
}

/**
 * Tracks the current play session and writes session_start / session_end events.
 * A session ends when the child leaves for the profile screen, the app stays in the
 * background for 60 seconds, or the app is killed (recovered on the next launch).
 */
export class SessionManager {
  private session: OpenSession | null = null;
  private timer: ActivityTimer | null = null;
  private lastPersist = 0;
  private backgroundedAt: number | null = null;

  constructor(
    private readonly store: Store,
    private readonly newId: () => string,
  ) {}

  get sessionId(): string | null {
    return this.session?.sessionId ?? null;
  }

  get profileId(): string | null {
    return this.session?.profileId ?? null;
  }

  async start(profileId: string, now: number): Promise<string> {
    await this.end();
    const sessionId = this.newId();
    this.session = { sessionId, profileId, startedAt: now, lastActivity: now, activeMs: 0 };
    this.timer = new ActivityTimer(now);
    this.lastPersist = 0;
    await this.store.recordSessionStart(profileId, sessionId, now);
    await this.persist(now, true);
    return sessionId;
  }

  /** Call on every touch or answer. */
  async touch(now: number): Promise<void> {
    if (!this.session || !this.timer) {
      return;
    }
    this.timer.touch(now);
    await this.persist(now, false);
  }

  /** Close the session. Safe to call when none is open. */
  async end(): Promise<void> {
    if (!this.session || !this.timer) {
      return;
    }
    const { sessionId, profileId } = this.session;
    const endedAt = this.timer.lastActivity;
    const seconds = this.timer.activeMs / 1000;
    this.session = null;
    this.timer = null;
    this.backgroundedAt = null;
    await this.store.recordSessionEnd(profileId, sessionId, endedAt, seconds);
    await this.store.deleteKv(OPEN_KEY);
  }

  async onBackground(now: number): Promise<void> {
    if (this.session && this.timer) {
      this.timer.touch(now);
      await this.persist(now, true);
      this.backgroundedAt = now;
    }
  }

  /**
   * Call when the app returns to the foreground.
   * @returns true when the session was closed because the app was away too long.
   */
  async onForeground(now: number): Promise<boolean> {
    const away = this.backgroundedAt;
    this.backgroundedAt = null;
    if (this.session && away !== null && now - away > BACKGROUND_END_MS) {
      await this.end();
      return true;
    }
    // Time spent away is not active time.
    this.timer?.resume(now);
    return false;
  }

  /** Close a session left open by a crash or kill. Call once at launch. */
  async recoverDangling(): Promise<void> {
    const raw = await this.store.getKv(OPEN_KEY);
    if (!raw) {
      return;
    }
    try {
      const open = JSON.parse(raw) as OpenSession;
      await this.store.recordSessionEnd(
        open.profileId,
        open.sessionId,
        open.lastActivity,
        open.activeMs / 1000,
      );
    } catch {
      // A damaged record is dropped. Losing one session is better than blocking launch.
    }
    await this.store.deleteKv(OPEN_KEY);
  }

  private async persist(now: number, force: boolean): Promise<void> {
    if (!this.session || !this.timer) {
      return;
    }
    if (!force && now - this.lastPersist < PERSIST_EVERY_MS) {
      return;
    }
    this.lastPersist = now;
    this.session.lastActivity = this.timer.lastActivity;
    this.session.activeMs = this.timer.activeMs;
    await this.store.setKv(OPEN_KEY, JSON.stringify(this.session));
  }
}
