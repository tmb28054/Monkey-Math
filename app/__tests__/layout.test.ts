import { COMPACT_BELOW_DP, screenLayout } from '../src/ui/layout';

describe('screen layout', () => {
  it('keeps the large layout on Fire tablets in both orientations', () => {
    for (const [w, h] of [
      [600, 961], // Fire HD 8 portrait
      [961, 600],
      [561, 958], // Fire 7 portrait
      [800, 1280], // Fire HD 10
    ]) {
      const layout = screenLayout(w as number, h as number);
      expect(layout.compact).toBe(false);
      expect(layout.keyHeight).toBe(72);
    }
  });

  it('uses the compact layout on phones', () => {
    const layout = screenLayout(411, 731);
    expect(layout.compact).toBe(true);
    expect(layout.landscape).toBe(false);
    expect(layout.storyFont).toBe(20);
    expect(screenLayout(731, 411).compact).toBe(true);
    expect(COMPACT_BELOW_DP).toBeGreaterThan(411);
  });

  it('fits header, question and the whole number pad on a small phone', () => {
    const h = 640; // a small phone's usable height
    const l = screenLayout(360, h);
    const header = Math.max(l.headerMonkey, 56, l.titleFont * 1.4 + l.slot + 6);
    const question = l.promptFont * 1.3 + 56 + l.answerHeight + 2 * l.questionGap + 2 * l.questionPadding;
    const pad = 4 * l.keyHeight + 3 * l.keyGap;
    expect(header + question + pad + 2 * 14 + 2 * 8).toBeLessThan(h);
  });

  it('keeps every key a comfortable touch target', () => {
    for (const l of [screenLayout(411, 731), screenLayout(800, 1280)]) {
      expect(l.keyHeight).toBeGreaterThanOrEqual(56);
      expect(l.keyWidth).toBeGreaterThanOrEqual(56);
      expect(l.answerHeight).toBeGreaterThanOrEqual(56);
    }
  });

  it('fits all 11 progress slots beside Back and the monkey on a phone', () => {
    const l = screenLayout(360, 640);
    const slots = 11 * l.slot + 10 * l.slotGap;
    const room = 360 - 28 - 76 - l.headerMonkey - 2 * 12;
    expect(slots).toBeLessThanOrEqual(room);
  });

  it('makes stories a little smaller in tablet landscape', () => {
    expect(screenLayout(1280, 800).storyFont).toBe(24);
    expect(screenLayout(800, 1280).storyFont).toBe(26);
  });
});
