export type Accessory = 'none' | 'bow' | 'cap' | 'glasses' | 'flower' | 'crown';

export interface Avatar {
  id: string;
  fur: string;
  belly: string;
  accessory: Accessory;
}

export const AVATARS: readonly Avatar[] = [
  { id: 'monkey-1', fur: '#8B5A2B', belly: '#F3D9B1', accessory: 'none' },
  { id: 'monkey-2', fur: '#A66A3A', belly: '#FBE5C8', accessory: 'bow' },
  { id: 'monkey-3', fur: '#6E4A2A', belly: '#EBCB9C', accessory: 'cap' },
  { id: 'monkey-4', fur: '#B07A4A', belly: '#FFF0D6', accessory: 'glasses' },
  { id: 'monkey-5', fur: '#7A5230', belly: '#F0D2A8', accessory: 'flower' },
  { id: 'monkey-6', fur: '#9A6A3A', belly: '#F7DFB9', accessory: 'crown' },
];

export function avatarById(id: string): Avatar {
  return AVATARS.find((a) => a.id === id) ?? (AVATARS[0] as Avatar);
}
