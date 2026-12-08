import { DEFAULT_INTRO_MODE, INTRO_MODES, INTRO_MODE_LABELS, localDay, parseIntroMode, shouldPlayIntro } from '../src/intro/schedule';
import { INTRO_SCENES, OBAN_AVATAR_ID, TEACHER_AVATAR_ID, introLengthMs } from '../src/intro/script';
import { AVATARS } from '../src/ui/avatars';

describe('Oban goes to Math School', () => {
  it('tells the five-part story in order', () => {
    expect(INTRO_SCENES.map((s) => s.id)).toEqual(['wake', 'pack', 'travel', 'school', 'together']);
    expect(INTRO_SCENES[3]?.caption).toBe('Welcome, Oban! Are you ready to learn math?');
    expect(INTRO_SCENES[4]?.caption).toBe("Let's learn together!");
  });

  it('lasts about 25 seconds', () => {
    expect(introLengthMs()).toBeGreaterThanOrEqual(20_000);
    expect(introLengthMs()).toBeLessThanOrEqual(30_000);
    expect(introLengthMs([])).toBe(0);
  });

  it('reads every scene aloud in plain words', () => {
    for (const scene of INTRO_SCENES) {
      expect(scene.say.length).toBeGreaterThan(10);
      expect(scene.say).not.toMatch(/[+×÷=_*/]/);
      expect(scene.say).not.toMatch(/milo/i);
      expect(scene.caption).not.toMatch(/milo/i);
    }
  });

  it('keeps Oban on the stage and makes each scene start where the last ended', () => {
    INTRO_SCENES.forEach((scene, i) => {
      for (const pose of [scene.from, scene.to]) {
        // Room on the left for the backpack, which hangs off Oban's side.
        expect(pose.x - pose.size / 2 - 0.3 * pose.size).toBeGreaterThanOrEqual(0);
        expect(pose.x + pose.size / 2).toBeLessThanOrEqual(1);
        expect(pose.y).toBeGreaterThan(0);
        expect(pose.y).toBeLessThan(1);
      }
      if (i > 0) {
        expect(scene.from).toEqual(INTRO_SCENES[i - 1]?.to);
      }
    });
  });

  it('picks up the backpack before leaving, and meets the teacher at school', () => {
    expect(INTRO_SCENES[0]?.backpack).toBe(false);
    expect(INTRO_SCENES.filter((s) => s.id !== 'wake').every((s) => s.backpack)).toBe(true);
    expect(INTRO_SCENES.filter((s) => s.teacher).every((s) => s.school)).toBe(true);
  });

  it('uses the blue-cap monkey for Oban and a different one for the teacher', () => {
    const ids = AVATARS.map((a) => a.id);
    expect(ids).toContain(OBAN_AVATAR_ID);
    expect(ids).toContain(TEACHER_AVATAR_ID);
    expect(AVATARS.find((a) => a.id === OBAN_AVATAR_ID)?.accessory).toBe('cap');
    expect(OBAN_AVATAR_ID).not.toBe(TEACHER_AVATAR_ID);
  });
});

describe('when the story plays', () => {
  it('offers three choices with grown-up labels, "every time" first', () => {
    expect(INTRO_MODES).toEqual(['always', 'daily', 'never']);
    expect(DEFAULT_INTRO_MODE).toBe('always');
    expect(INTRO_MODES.map((m) => INTRO_MODE_LABELS[m])).toEqual(['Every time', 'Once a day', 'Never']);
  });

  it('reads saved choices and falls back to "every time"', () => {
    expect(parseIntroMode('daily')).toBe('daily');
    expect(parseIntroMode('never')).toBe('never');
    expect(parseIntroMode('always')).toBe('always');
    expect(parseIntroMode('weekly')).toBe('always');
    expect(parseIntroMode(null)).toBe('always');
    expect(parseIntroMode(undefined)).toBe('always');
  });

  it('names the day on the tablet calendar, padded', () => {
    expect(localDay(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05');
    expect(localDay(new Date(2026, 11, 25, 0, 1).getTime())).toBe('2026-12-25');
  });

  it('decides from the choice and the day last seen', () => {
    const today = '2026-12-07';
    expect(shouldPlayIntro('always', today, today)).toBe(true);
    expect(shouldPlayIntro('always', null, today)).toBe(true);
    expect(shouldPlayIntro('never', null, today)).toBe(false);
    expect(shouldPlayIntro('daily', null, today)).toBe(true);
    expect(shouldPlayIntro('daily', '2026-12-06', today)).toBe(true);
    expect(shouldPlayIntro('daily', today, today)).toBe(false);
  });
});
