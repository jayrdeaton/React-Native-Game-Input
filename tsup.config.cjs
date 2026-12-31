// Four entries: the pure root barrel (src/index.ts), the ./tilt and ./keys subpaths' React hooks (built
// to dist/tilt/index.* and dist/keys/index.*), kept apart so the root never loads react or react-native,
// and ./interface-orientation, kept apart so nothing else loads expo-screen-orientation. See package.json's "exports" and CLAUDE.md's "The tilt subpath".
module.exports = require('@infinitetoken/tsconfig/tsup/lib')(['src/index.ts', 'src/tilt/index.ts', 'src/keys/index.ts', 'src/interfaceOrientation/index.ts'])
