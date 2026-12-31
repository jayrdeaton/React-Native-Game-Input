// Platform.OS, which tests set per case (native or web), and the window trackInterfaceOrientation measures; the real module is Flow
// source that this ts-jest-only config can't load.
export const Platform: { OS: 'ios' | 'android' | 'web' } = { OS: 'ios' }
export const Dimensions = { get: jest.fn(() => ({ width: 402, height: 874, scale: 3, fontScale: 1 })) }
