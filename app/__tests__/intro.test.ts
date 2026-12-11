import { DEFAULT_INTRO_MODE, INTRO_MODES, INTRO_MODE_LABELS, localDay, parseIntroMode, shouldPlayIntro } from '../src/intro/schedule';
import {
  HOP_MS,
  bodyMotion,
  bounceFor,
  cueTimes,
  eyeShift,
  limbAngle,
  pivotAt,
  pivotBottom,
  pivotTop,
  squash,
} from '../src/intro/motion';
import { INTRO_SCENES, ObanAction, OBAN_AVATAR_ID, TEACHER_AVATAR_ID, introLengthMs } from '../src/intro/script';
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
        expect(pose.x - pose.size / 2 - 0.16 * pose.size).toBeGreaterThanOrEqual(0);
        expect(pose.x + pose.size / 2).toBeLessThanOrEqual(1);
        expect(pose.y).toBeGreaterThan(0);
        expect(pose.y).toBeLessThan(1);
      }
      if (i > 0) {
        expect(scene.from).toEqual(INTRO_SCENES[i - 1]?.to);
      }
    });
  });

  it('keeps Oban\'s whole body on the stage when it shows', () => {
    for (const scene of INTRO_SCENES.filter((sc) => sc.body)) {
      for (const pose of [scene.from, scene.to]) {
        // The figure is 1.5 head widths tall and the head is centred on y, so the feet are 1.0 head widths below.
        expect(pose.y + pose.size).toBeLessThanOrEqual(1);
      }
    }
  });

  it('only shows his head and arms in his tree, and the full figure once he climbs down', () => {
    expect(INTRO_SCENES.map((s) => s.body)).toEqual([false, true, true, true, true]);
  });

  it('gives each scene an action, an expression, a speaker and sounds', () => {
    expect(INTRO_SCENES.map((s) => s.action)).toEqual(['cheer', 'walk', 'hop', 'idle', 'cheer']);
    expect(INTRO_SCENES.map((s) => s.speaker)).toEqual([null, null, null, 'teacher', 'oban']);
    for (const scene of INTRO_SCENES) {
      expect(Math.abs(scene.look)).toBeLessThanOrEqual(1);
      expect(['happy', 'cheer', 'think']).toContain(scene.mood);
      for (const cue of scene.sounds) {
        expect(cue.at).toBeLessThan(scene.minMs);
      }
    }
    expect(INTRO_SCENES.flatMap((s) => s.sounds.map((c) => c.sfx))).toEqual(['pop', 'boing', 'bell', 'complete']);
  });

  it('plays a boing with every landing while Oban hops', () => {
    const travel = INTRO_SCENES.find((s) => s.id === 'travel')!;
    expect(travel.sounds[0]?.every).toBe(HOP_MS);
    expect(bounceFor('hop').ms).toBe(HOP_MS);
  });

  it('moves the camera smoothly, always zoomed in enough that no edge shows', () => {
    INTRO_SCENES.forEach((scene, i) => {
      const { zoomFrom, zoomTo, panFrom, panTo } = scene.camera;
      expect(Math.min(zoomFrom, zoomTo)).toBeGreaterThan(1);
      expect(Math.max(zoomFrom, zoomTo)).toBeLessThanOrEqual(1.12);
      // Zooming by z hides (z - 1) / 2 of the width on each side, which is as far as the picture may slide.
      for (const pan of [panFrom, panTo]) {
        expect(Math.abs(pan)).toBeLessThanOrEqual((Math.min(zoomFrom, zoomTo) - 1) / 2);
      }
      if (i > 0) {
        expect(panFrom).toBe(INTRO_SCENES[i - 1]?.camera.panTo);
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

describe('cartoon motion', () => {
  const actions: ObanAction[] = ['idle', 'walk', 'hop', 'wave', 'cheer'];

  it('has a motion for every action, with arms that lift outwards on both sides', () => {
    for (const action of actions) {
      const m = bodyMotion(action);
      expect(m.swingMs).toBeGreaterThan(0);
      // The two arms mirror each other: one turns clockwise, the other anticlockwise.
      expect(Math.sign(m.leftArm.rest) * Math.sign(m.rightArm.rest)).toBeLessThanOrEqual(0);
    }
    expect(bodyMotion('walk').leg.swing).toBeGreaterThan(0);
    expect(bodyMotion('idle').leg.swing).toBe(0);
    expect(Math.abs(bodyMotion('cheer').leftArm.rest)).toBeGreaterThan(100);
    expect(Math.abs(bodyMotion('wave').rightArm.rest)).toBeGreaterThan(100);
  });

  it('swings a limb around its rest angle', () => {
    const arm = { rest: 10, swing: 20 };
    expect([limbAngle(arm, -1), limbAngle(arm, 0), limbAngle(arm, 1)]).toEqual([-10, 10, 30]);
  });

  it('turns around a joint by moving there, turning and moving back', () => {
    expect(pivotAt(5, -7, 30)).toEqual([
      { translateX: 5 },
      { translateY: -7 },
      { rotate: '30deg' },
      { translateX: -5 },
      { translateY: 7 },
    ]);
    expect(pivotTop(40, 10)[1]).toEqual({ translateY: -20 });
    expect(pivotBottom(40, 10)[1]).toEqual({ translateY: 20 });
    expect(pivotTop(40, 10)[2]).toEqual({ rotate: '10deg' });
  });

  it('moves the pupils towards where Oban looks, within limits', () => {
    expect(eyeShift(0)).toBe(0);
    expect(eyeShift(1)).toBe(3);
    expect(eyeShift(-0.5)).toBe(-1.5);
    expect(eyeShift(9)).toBe(3);
    expect(eyeShift(-9)).toBe(-3);
  });

  it('lists every time a sound plays during a scene', () => {
    expect(cueTimes({ sfx: 'pop', at: 2200 }, 4500)).toEqual([2200]);
    expect(cueTimes({ sfx: 'pop', at: 5000 }, 4500)).toEqual([]);
    expect(cueTimes({ sfx: 'boing', at: 700, every: 800 }, 3500)).toEqual([700, 1500, 2300, 3100]);
  });

  it('squashes in the crouch, stretches in the air, and is normal at rest', () => {
    expect(squash(0)).toEqual({ scaleX: 1, scaleY: 1 });
    expect(squash(1).scaleY).toBeGreaterThan(1);
    expect(squash(1).scaleX).toBeLessThan(1);
    expect(squash(-1).scaleY).toBeLessThan(1);
    expect(squash(-1).scaleX).toBeGreaterThan(1);
  });

  it('bounces high when hopping and only a little otherwise', () => {
    expect(bounceFor('hop').rise).toBeGreaterThan(bounceFor('walk').rise);
    expect(bounceFor('walk').rise).toBeGreaterThan(bounceFor('idle').rise);
    expect(bounceFor('cheer').ms).toBe(500);
    expect(bounceFor('walk').ms).toBe(600);
    expect(bounceFor('wave')).toEqual(bounceFor('idle'));
  });
});
