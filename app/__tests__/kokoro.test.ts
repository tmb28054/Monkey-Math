/** Tests for the thin Kokoro native-module wrapper, with a fake module. */
type Fake = {
  isBundled: jest.Mock;
  load: jest.Mock;
  benchmark: jest.Mock;
  speak: jest.Mock;
  stop: jest.Mock;
};

function load(native: Fake | null) {
  let mod: typeof import('../src/audio/kokoro') | undefined;
  jest.isolateModules(() => {
    jest.doMock('expo', () => ({ requireOptionalNativeModule: jest.fn(() => native) }));
    mod = require('../src/audio/kokoro');
  });
  return mod as typeof import('../src/audio/kokoro');
}

describe('kokoro wrapper', () => {
  it('reports no voice when the native module is missing', () => {
    expect(load(null).kokoroBundled()).toBe(false);
  });

  it('passes every call through to the native module', async () => {
    const native: Fake = {
      isBundled: jest.fn(() => true),
      load: jest.fn(async () => true),
      benchmark: jest.fn(async () => 0.25),
      speak: jest.fn(async () => undefined),
      stop: jest.fn(),
    };
    const k = load(native);
    expect(k.kokoroBundled()).toBe(true);
    await expect(k.loadKokoro()).resolves.toBe(true);
    await expect(k.benchmarkKokoro('hi', 18)).resolves.toBe(0.25);
    expect(native.benchmark).toHaveBeenCalledWith('hi', 18);
    await k.speakKokoro('hello', 18, 0.95);
    expect(native.speak).toHaveBeenCalledWith('hello', 18, 0.95);
    k.stopKokoro();
    expect(native.stop).toHaveBeenCalled();
  });

  it('reports no voice when the module exists but the files are not bundled', () => {
    const native = { isBundled: jest.fn(() => false) } as unknown as Fake;
    expect(load(native).kokoroBundled()).toBe(false);
  });
});
