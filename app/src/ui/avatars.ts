export type Accessory =
  | 'none'
  | 'bow'
  | 'cap'
  | 'glasses'
  | 'flower'
  | 'crown'
  | 'sunglasses'
  | 'partyhat'
  | 'bandana'
  | 'headphones'
  | 'wizard'
  | 'chef'
  | 'cowboy'
  | 'eyepatch'
  | 'mustache'
  | 'santahat'
  | 'elfhat'
  | 'antlers'
  | 'holly'
  | 'scarf'
  | 'snowflake'
  | 'gingerbread'
  | 'ornament'
  | 'candybow'
  | 'star'
  | 'skeleton'
  | 'witchhat'
  | 'pumpkin'
  | 'bat'
  | 'newyearhat'
  | 'tophat'
  | 'confetti'
  | 'heartcrown'
  | 'heartglasses'
  | 'heartcheeks'
  | 'bunnyears'
  | 'egg'
  | 'chick'
  | 'stripedhat'
  | 'starshades'
  | 'fireworks'
  | 'pilgrimhat'
  | 'turkey'
  | 'leaves';
export type AvatarGroup =
  | 'monkey'
  | 'christmas'
  | 'halloween'
  | 'newyear'
  | 'valentine'
  | 'easter'
  | 'july4'
  | 'thanksgiving';
export interface Avatar {
  id: string;
  /** Read aloud by screen readers, and the label on the picker button. */
  name: string;
  group: AvatarGroup;
  fur: string;
  belly: string;
  accessory: Accessory;
}
const monkey = (id: number, name: string, fur: string, belly: string, accessory: Accessory): Avatar => ({
  id: `monkey-${id}`,
  name,
  group: 'monkey',
  fur,
  belly,
  accessory,
});
const holiday =
  (group: AvatarGroup, prefix: string) =>
  (id: number, name: string, fur: string, belly: string, accessory: Accessory): Avatar => ({
    id: `${prefix}-${id}`,
    name,
    group,
    fur,
    belly,
    accessory,
  });
const christmas = holiday('christmas', 'xmas');
const halloween = holiday('halloween', 'halloween');
const newYear = holiday('newyear', 'newyear');
const valentine = holiday('valentine', 'valentine');
const easter = holiday('easter', 'easter');
const july4 = holiday('july4', 'july4');
const thanksgiving = holiday('thanksgiving', 'thanksgiving');
/** The first six keep their ids, so profiles saved by earlier versions still show the same face. */
export const AVATARS: readonly Avatar[] = [
  monkey(1, 'Plain monkey', '#8B5A2B', '#F3D9B1', 'none'),
  monkey(2, 'Bow monkey', '#A66A3A', '#FBE5C8', 'bow'),
  monkey(3, 'Cap monkey', '#6E4A2A', '#EBCB9C', 'cap'),
  monkey(4, 'Glasses monkey', '#B07A4A', '#FFF0D6', 'glasses'),
  monkey(5, 'Flower monkey', '#7A5230', '#F0D2A8', 'flower'),
  monkey(6, 'Crown monkey', '#9A6A3A', '#F7DFB9', 'crown'),
  monkey(7, 'Sunglasses monkey', '#C98A4B', '#FFE9C2', 'sunglasses'),
  monkey(8, 'Party hat monkey', '#7B4B2A', '#F1D3A5', 'partyhat'),
  monkey(9, 'Pirate monkey', '#5E3B22', '#E8C79A', 'bandana'),
  monkey(10, 'Headphones monkey', '#A0703C', '#FBE0B8', 'headphones'),
  monkey(11, 'Wizard monkey', '#8E6BBF', '#EBDDF7', 'wizard'),
  monkey(12, 'Chef monkey', '#B9824E', '#FFF1D9', 'chef'),
  monkey(13, 'Cowboy monkey', '#9C6B3C', '#F6DDB6', 'cowboy'),
  monkey(14, 'Eye patch monkey', '#6F4A2C', '#EBCB9C', 'eyepatch'),
  monkey(15, 'Mustache monkey', '#7A5A3A', '#F0D8B0', 'mustache'),
  monkey(16, 'Blue bow monkey', '#5B8DEF', '#DCE8FF', 'bow'),
  monkey(17, 'Green flower monkey', '#5DB075', '#DDF3E2', 'flower'),
  monkey(18, 'Pink crown monkey', '#E98FB5', '#FFE3EE', 'crown'),
  monkey(19, 'Orange glasses monkey', '#E8943A', '#FFE2BE', 'glasses'),
  monkey(20, 'Purple party monkey', '#8C6BC8', '#E6DCF6', 'partyhat'),
  monkey(21, 'Gray cap monkey', '#8A8F98', '#E3E5E8', 'cap'),
  monkey(22, 'Cream bandana monkey', '#E3C08D', '#FFF6E3', 'bandana'),
  monkey(23, 'Red cowboy monkey', '#D4584E', '#FFDAD5', 'cowboy'),
  monkey(24, 'Teal wizard monkey', '#3FB8B0', '#D8F5F2', 'wizard'),
  monkey(25, 'Dark crown monkey', '#3B3B3F', '#CFCFD6', 'crown'),
  monkey(26, 'Golden mustache monkey', '#D8A62B', '#FFF0BF', 'mustache'),
  monkey(27, 'Skeleton monkey', '#F4F1E8', '#FFFFFF', 'skeleton'),
  christmas(1, 'Santa hat monkey', '#8B5A2B', '#F3D9B1', 'santahat'),
  christmas(2, 'Elf hat monkey', '#A66A3A', '#FBE5C8', 'elfhat'),
  christmas(3, 'Reindeer monkey', '#9A6A3A', '#F7DFB9', 'antlers'),
  christmas(4, 'Holly monkey', '#7A5230', '#F0D2A8', 'holly'),
  christmas(5, 'Scarf monkey', '#B07A4A', '#FFF0D6', 'scarf'),
  christmas(6, 'Snowflake monkey', '#BFD9F2', '#FFFFFF', 'snowflake'),
  christmas(7, 'Gingerbread monkey', '#B5733A', '#D9A066', 'gingerbread'),
  christmas(8, 'Ornament monkey', '#6E4A2A', '#EBCB9C', 'ornament'),
  christmas(9, 'Candy cane bow monkey', '#C98A4B', '#FFE9C2', 'candybow'),
  christmas(10, 'Star monkey', '#8E6BBF', '#EBDDF7', 'star'),
  halloween(1, 'Witch monkey', '#6B8E4E', '#DDEBC9', 'witchhat'),
  halloween(2, 'Pumpkin monkey', '#8B5A2B', '#F3D9B1', 'pumpkin'),
  halloween(3, 'Bat monkey', '#4B3A5E', '#D9CCE8', 'bat'),
  newYear(1, 'New Year hat monkey', '#A66A3A', '#FBE5C8', 'newyearhat'),
  newYear(2, 'Top hat monkey', '#7A5230', '#F0D2A8', 'tophat'),
  newYear(3, 'Confetti monkey', '#C98A4B', '#FFE9C2', 'confetti'),
  valentine(1, 'Heart crown monkey', '#E98FB5', '#FFE3EE', 'heartcrown'),
  valentine(2, 'Heart glasses monkey', '#9A6A3A', '#F7DFB9', 'heartglasses'),
  valentine(3, 'Love monkey', '#8B5A2B', '#F3D9B1', 'heartcheeks'),
  easter(1, 'Bunny monkey', '#D9C7B0', '#FFF6EA', 'bunnyears'),
  easter(2, 'Egg monkey', '#B07A4A', '#FFF0D6', 'egg'),
  easter(3, 'Chick monkey', '#8E6BBF', '#EBDDF7', 'chick'),
  july4(1, 'Stars and stripes monkey', '#6E4A2A', '#EBCB9C', 'stripedhat'),
  july4(2, 'Star shades monkey', '#A0703C', '#FBE0B8', 'starshades'),
  july4(3, 'Fireworks monkey', '#5B8DEF', '#DCE8FF', 'fireworks'),
  thanksgiving(1, 'Pilgrim monkey', '#9C6B3C', '#F6DDB6', 'pilgrimhat'),
  thanksgiving(2, 'Turkey monkey', '#B9824E', '#FFF1D9', 'turkey'),
  thanksgiving(3, 'Autumn leaf monkey', '#D4584E', '#FFDAD5', 'leaves'),
];
const facesIn = (group: AvatarGroup): readonly Avatar[] => AVATARS.filter((a) => a.group === group);
export const MONKEY_AVATARS: readonly Avatar[] = facesIn('monkey');
export const CHRISTMAS_AVATARS: readonly Avatar[] = facesIn('christmas');
export function avatarById(id: string): Avatar {
  return AVATARS.find((a) => a.id === id) ?? (AVATARS[0] as Avatar);
}
/** Christmas faces are offered from 1 December to 6 January, by the tablet's own calendar. */
export function isChristmasSeason(ms: number): boolean {
  const date = new Date(ms);
  return date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 6);
}
const DAY_MS = 86_400_000;
/** Whole days from one calendar date to another, ignoring the time of day and daylight saving. */
function daysBetween(from: Date, to: Date): number {
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((b - a) / DAY_MS);
}
/** Easter Sunday (Western church) for a year, by the anonymous Gregorian algorithm. */
export function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}
/** US Thanksgiving: the fourth Thursday of November. */
export function thanksgivingDay(year: number): Date {
  const firstThursday = 1 + ((4 - new Date(year, 10, 1).getDay() + 7) % 7);
  return new Date(year, 10, firstThursday + 21);
}
export const isHalloweenSeason = (ms: number): boolean => new Date(ms).getMonth() === 9;
export function isNewYearSeason(ms: number): boolean {
  const date = new Date(ms);
  return (date.getMonth() === 11 && date.getDate() >= 26) || (date.getMonth() === 0 && date.getDate() <= 6);
}
export function isValentineSeason(ms: number): boolean {
  const date = new Date(ms);
  return date.getMonth() === 1 && date.getDate() <= 14;
}
/** From two weeks before Easter Sunday to Easter Monday. */
export function isEasterSeason(ms: number): boolean {
  const date = new Date(ms);
  const days = daysBetween(easterSunday(date.getFullYear()), date);
  return days >= -14 && days <= 1;
}
/** From 25 June to 7 July. */
export function isJuly4Season(ms: number): boolean {
  const date = new Date(ms);
  return (date.getMonth() === 5 && date.getDate() >= 25) || (date.getMonth() === 6 && date.getDate() <= 7);
}
/** From 1 November to the Sunday after Thanksgiving. */
export function isThanksgivingSeason(ms: number): boolean {
  const date = new Date(ms);
  const days = daysBetween(thanksgivingDay(date.getFullYear()), date);
  return (date.getMonth() === 10 || date.getMonth() === 11) && days <= 3;
}
export interface Holiday {
  group: AvatarGroup;
  /** The heading above the holiday's faces in the picker. */
  title: string;
  faces: readonly Avatar[];
  isActive: (ms: number) => boolean;
}
/** Faces that are offered only around a holiday. A child who picked one keeps it all year. */
export const HOLIDAYS: readonly Holiday[] = [
  { group: 'valentine', title: "Valentine's Day", faces: facesIn('valentine'), isActive: isValentineSeason },
  { group: 'easter', title: 'Easter', faces: facesIn('easter'), isActive: isEasterSeason },
  { group: 'july4', title: '4th of July', faces: facesIn('july4'), isActive: isJuly4Season },
  { group: 'halloween', title: 'Halloween', faces: facesIn('halloween'), isActive: isHalloweenSeason },
  { group: 'thanksgiving', title: 'Thanksgiving', faces: facesIn('thanksgiving'), isActive: isThanksgivingSeason },
  { group: 'christmas', title: 'Christmas', faces: CHRISTMAS_AVATARS, isActive: isChristmasSeason },
  { group: 'newyear', title: 'New Year', faces: facesIn('newyear'), isActive: isNewYearSeason },
];
export const activeHolidays = (ms: number): readonly Holiday[] => HOLIDAYS.filter((h) => h.isActive(ms));
