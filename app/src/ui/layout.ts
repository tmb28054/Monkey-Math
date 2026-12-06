/**
 * Sizes for the play and map screens. Phones get a compact layout so the whole
 * number pad, including Go, fits on screen. Tablets keep the large layout.
 */

/** Screens whose shorter side is below this many dp are phones. */
export const COMPACT_BELOW_DP = 520;

export interface ScreenLayout {
  compact: boolean;
  landscape: boolean;
  /** Header */
  backFont: number;
  titleFont: number;
  headerMonkey: number;
  slot: number;
  slotGap: number;
  slotBanana: number;
  /** Question */
  questionPadding: number;
  questionGap: number;
  promptFont: number;
  storyFont: number;
  hearFont: number;
  answerHeight: number;
  answerWidth: number;
  answerFont: number;
  /** Number pad */
  keyWidth: number;
  keyHeight: number;
  keyGap: number;
  keyFont: number;
  /** Level map header */
  helloFont: number;
  subFont: number;
  mapMonkey: number;
  switchFont: number;
}

const LARGE: Omit<ScreenLayout, 'compact' | 'landscape' | 'storyFont'> = {
  backFont: 20,
  titleFont: 24,
  headerMonkey: 64,
  slot: 30,
  slotGap: 4,
  slotBanana: 26,
  questionPadding: 16,
  questionGap: 12,
  promptFont: 56,
  hearFont: 20,
  answerHeight: 84,
  answerWidth: 220,
  answerFont: 52,
  keyWidth: 92,
  keyHeight: 72,
  keyGap: 10,
  keyFont: 34,
  helloFont: 34,
  subFont: 20,
  mapMonkey: 72,
  switchFont: 20,
};

// Every touch target stays at least 56 dp tall (NFR-2).
const COMPACT: Omit<ScreenLayout, 'compact' | 'landscape' | 'storyFont'> = {
  backFont: 16,
  titleFont: 18,
  headerMonkey: 40,
  slot: 16,
  slotGap: 1,
  slotBanana: 12,
  questionPadding: 10,
  questionGap: 8,
  promptFont: 40,
  hearFont: 16,
  answerHeight: 60,
  answerWidth: 180,
  answerFont: 40,
  keyWidth: 76,
  keyHeight: 60,
  keyGap: 8,
  keyFont: 28,
  helloFont: 26,
  subFont: 16,
  mapMonkey: 56,
  switchFont: 16,
};

/** Pick the layout for a window size in dp. */
export function screenLayout(width: number, height: number): ScreenLayout {
  const compact = Math.min(width, height) < COMPACT_BELOW_DP;
  const landscape = width > height;
  const sizes = compact ? COMPACT : LARGE;
  const storyFont = compact ? 20 : landscape ? 24 : 26;
  return { ...sizes, compact, landscape, storyFont };
}
