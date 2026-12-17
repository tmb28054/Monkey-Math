import {
  AVATARS,
  CHRISTMAS_AVATARS,
  HOLIDAYS,
  MONKEY_AVATARS,
  activeHolidays,
  avatarById,
  easterSunday,
  isChristmasSeason,
  thanksgivingDay,
} from '../src/ui/avatars';
describe('avatars', () => {
  it('has 27 year-round faces, 10 Christmas faces and 3 faces for each other holiday', () => {
    expect(MONKEY_AVATARS).toHaveLength(27);
    expect(CHRISTMAS_AVATARS).toHaveLength(10);
    expect(HOLIDAYS).toHaveLength(7);
    for (const h of HOLIDAYS.filter((x) => x.group !== 'christmas')) expect(h.faces).toHaveLength(3);
    expect(AVATARS).toHaveLength(55);
  });
  it('makes the skeleton monkey a year-round face', () => {
    expect(avatarById('monkey-27')).toMatchObject({ name: 'Skeleton monkey', accessory: 'skeleton', group: 'monkey' });
  });
  it('gives every face its own id, name and look', () => {
    expect(new Set(AVATARS.map((a) => a.id)).size).toBe(AVATARS.length);
    expect(new Set(AVATARS.map((a) => a.name)).size).toBe(AVATARS.length);
    expect(new Set(AVATARS.map((a) => `${a.fur}|${a.accessory}`)).size).toBe(AVATARS.length);
  });
  it('keeps the first six ids that earlier versions saved', () => {
    expect(AVATARS.slice(0, 6).map((a) => a.id)).toEqual(['monkey-1', 'monkey-2', 'monkey-3', 'monkey-4', 'monkey-5', 'monkey-6']);
    expect(avatarById('monkey-3').accessory).toBe('cap');
  });
  it('finds Christmas faces by id and falls back to the first face for an unknown id', () => {
    expect(avatarById('xmas-1').accessory).toBe('santahat');
    expect(avatarById('nope').id).toBe('monkey-1');
  });
  it('puts only Christmas faces in the Christmas group', () => {
    expect(CHRISTMAS_AVATARS.every((a) => a.id.startsWith('xmas-'))).toBe(true);
    expect(MONKEY_AVATARS.every((a) => a.id.startsWith('monkey-'))).toBe(true);
  });
});
describe('isChristmasSeason', () => {
  const day = (y: number, m: number, d: number) => new Date(y, m, d, 12).getTime();
  it.each([
    [2026, 11, 1],
    [2026, 11, 31],
    [2027, 0, 1],
    [2027, 0, 6],
  ])('is on for %i-%i-%i', (y, m, d) => {
    expect(isChristmasSeason(day(y, m, d))).toBe(true);
  });
  it.each([
    [2026, 10, 30],
    [2027, 0, 7],
    [2026, 5, 15],
  ])('is off for %i-%i-%i', (y, m, d) => {
    expect(isChristmasSeason(day(y, m, d))).toBe(false);
  });
});

describe('holiday dates', () => {
  const names = ([y, m, d]: readonly number[]) => activeHolidays(new Date(y as number, m as number, d as number, 12).getTime()).map((h) => h.group);
  it('computes Easter Sunday and Thanksgiving', () => {
    expect(easterSunday(2026)).toEqual(new Date(2026, 3, 5));
    expect(easterSunday(2027)).toEqual(new Date(2027, 2, 28));
    expect(easterSunday(2025)).toEqual(new Date(2025, 3, 20));
    expect(thanksgivingDay(2026)).toEqual(new Date(2026, 10, 26));
    expect(thanksgivingDay(2027)).toEqual(new Date(2027, 10, 25));
    expect(thanksgivingDay(2025)).toEqual(new Date(2025, 10, 27));
  });
  it.each([
    ['halloween', [2026, 9, 1], [2026, 9, 31], [2026, 8, 30], [2026, 10, 1]],
    ['newyear', [2026, 11, 26], [2027, 0, 6], [2026, 11, 25], [2027, 0, 7]],
    ['valentine', [2027, 1, 1], [2027, 1, 14], [2027, 0, 31], [2027, 1, 15]],
    ['easter', [2026, 2, 22], [2026, 3, 6], [2026, 2, 21], [2026, 3, 7]],
    ['july4', [2026, 5, 25], [2026, 6, 7], [2026, 5, 24], [2026, 6, 8]],
    ['thanksgiving', [2026, 10, 1], [2026, 10, 29], [2026, 9, 31], [2026, 10, 30]],
  ] as const)('shows %s faces only inside its window', (group, first, last, before, after) => {
    expect(names(first)).toContain(group);
    expect(names(last)).toContain(group);
    expect(names(before)).not.toContain(group);
    expect(names(after)).not.toContain(group);
  });
  it('runs Thanksgiving to the Sunday after, even into December', () => {
    expect(names([2028, 10, 26])).toContain('thanksgiving');
    expect(names([2028, 10, 27])).not.toContain('thanksgiving');
    expect(names([2024, 11, 1])).toContain('thanksgiving');
    expect(names([2024, 11, 2])).not.toContain('thanksgiving');
    expect(names([2026, 11, 1])).not.toContain('thanksgiving');
  });
  it('shows no holiday faces on an ordinary day', () => {
    expect(names([2026, 7, 15])).toEqual([]);
  });
});
