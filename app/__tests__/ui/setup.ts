/**
 * Shared setup for component tests: fake native modules so screens render in Node.
 * Speech finishes at once, so screens move on without waiting.
 */
jest.mock('react-native-worklets', () => require('react-native-worklets/src/mock'));
jest.mock('react-native-reanimated', () => require('./reanimatedFake'));

jest.mock('expo-speech', () => ({
  speak: jest.fn((_text: string, options?: { onDone?: () => void }) => options?.onDone?.()),
  stop: jest.fn(),
  getAvailableVoicesAsync: jest.fn(async () => []),
}));

jest.mock('expo-audio', () => ({
  createAudioPlayer: jest.fn(() => ({ seekTo: jest.fn(), play: jest.fn() })),
}));

jest.mock('expo-crypto', () => ({ randomUUID: () => 'uuid' }));
// Kokoro is a native module; component tests use the tablet voice fake above.
jest.mock('../../src/audio/kokoro', () => ({
  kokoroBundled: () => false,
  loadKokoro: jest.fn(),
  benchmarkKokoro: jest.fn(),
  speakKokoro: jest.fn(),
  stopKokoro: jest.fn(),
}));

// Safe areas come from the device. The library's own mock gives fixed insets.
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
