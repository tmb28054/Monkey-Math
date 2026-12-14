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
  | 'star';
export type AvatarGroup = 'monkey' | 'christmas';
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
const christmas = (id: number, name: string, fur: string, belly: string, accessory: Accessory): Avatar => ({
  id: `xmas-${id}`,
  name,
  group: 'christmas',
  fur,
  belly,
  accessory,
});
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
];
export const MONKEY_AVATARS: readonly Avatar[] = AVATARS.filter((a) => a.group === 'monkey');
export const CHRISTMAS_AVATARS: readonly Avatar[] = AVATARS.filter((a) => a.group === 'christmas');
export function avatarById(id: string): Avatar {
  return AVATARS.find((a) => a.id === id) ?? (AVATARS[0] as Avatar);
}
/** Christmas faces are offered from 1 December to 6 January, by the tablet's own calendar. */
export function isChristmasSeason(ms: number): boolean {
  const date = new Date(ms);
  return date.getMonth() === 11 || (date.getMonth() === 0 && date.getDate() <= 6);
}
