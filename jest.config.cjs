module.exports = require('@infinitetoken/jest-config/react-native')({
  moduleNameMapper: {
    '^expo-screen-orientation$': '<rootDir>/src/__mocks__/expo-screen-orientation.ts',
    '^react-native$': '<rootDir>/src/__mocks__/react-native.ts'
  },
  overrides: {
    // The default already excludes src/index.ts; the subpaths' barrels are pure re-exports too.
    collectCoverageFrom: ['src/**/*.{ts,tsx}', '!src/**/*.d.ts', '!src/index.ts', '!src/tilt/index.ts', '!src/keys/index.ts', '!src/interfaceOrientation/index.ts']
  }
})
