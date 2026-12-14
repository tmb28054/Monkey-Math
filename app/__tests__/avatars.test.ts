import { AVATARS, CHRISTMAS_AVATARS, MONKEY_AVATARS, avatarById, isChristmasSeason } from '../src/ui/avatars';
describe('avatars', () => {
  it('has 26 monkey faces and 10 Christmas faces', () => {
    expect(MONKEY_AVATARS).toHaveLength(26);
    expect(CHRISTMAS_AVATARS).toHaveLength(10);
    expect(AVATARS).toHaveLength(36);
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
