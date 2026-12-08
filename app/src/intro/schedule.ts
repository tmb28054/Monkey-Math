/** When a child sees "Oban goes to Math School" after picking their monkey. */
export type IntroMode = 'always' | 'daily' | 'never';

export const INTRO_MODES: readonly IntroMode[] = ['always', 'daily', 'never'];
export const DEFAULT_INTRO_MODE: IntroMode = 'always';

export const INTRO_MODE_LABELS: Record<IntroMode, string> = {
  always: 'Every time',
  daily: 'Once a day',
  never: 'Never',
};

/** Unknown or missing values (for example from an older database) fall back to the default. */
export function parseIntroMode(value: string | null | undefined): IntroMode {
  return INTRO_MODES.find((m) => m === value) ?? DEFAULT_INTRO_MODE;
}

/** The tablet's calendar date, as YYYY-MM-DD, in its own time zone. */
export function localDay(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * Whether to play the story now.
 * @param seenDay the last day the child saw (or skipped) it, or null if never.
 */
export function shouldPlayIntro(mode: IntroMode, seenDay: string | null, today: string): boolean {
  if (mode === 'always') {
    return true;
  }
  if (mode === 'never') {
    return false;
  }
  return seenDay !== today;
}
