# CLAUDE.md

This file provides guidance to Claude Code when working in this repository.

# @tastic/input

Pure, worklet-safe input resolvers for React Native games: swipe/vector-to-direction
classification, keyboard scheme mapping, drag-based aim vectors (pull/push), flick-throw velocity, tap
detection, tilt math and held-key tilt. **The root entry has no React or React Native dependency**; the
exceptions are the `useTilt` sensor hook in its own `./tilt` subpath (`src/tilt/`) and the `useKeyEvents`
keyboard hook in `./keys` (`src/keys/`), which has this package's one native module (`ios/`), and
`./interface-orientation` (`src/interfaceOrientation/`), which reads expo-screen-orientation.

Why the subpath rather than a React-free package with an app-local hook: tilt is user input, so it
belongs here, and Labyrinth, PuckTastic's Paddles/Breaker and Swirlio all want the same sensor plumbing
(subscribe, interval set and restore, permission, watchdog, baseline). The hook needs React state and
`Platform.OS`, so it can't live in the root without making every headless or UI-thread caller load react
and react-native; a separate entry keeps the root pure (precedent: `@rific/feedback-press/audio`,
`@tastic/hud/skia`). Approved by Jay 2026-11-12. Keep it that way: nothing under `src/` outside
`src/tilt/`, `src/keys/` and `src/interfaceOrientation/` may import react or react-native, and only the last
may import expo-screen-orientation (`interfaceOrientationEntry.test.ts`).

Part of the `@tastic` package ecosystem (the game-focused corner of the `@rific`/InfiniteToken fleet).
Built on [`@tastic/core`](https://github.com/jayrdeaton/react-native-game-core)'s `Vec2`; deliberately
does not depend on `@tastic/physics` or `@tastic/split-screen` (player-zone routing is out of scope
here - that's `@tastic/split-screen`'s job). Published at
https://www.npmjs.com/package/@tastic/input (`publishConfig.access: "public"`, confirmed live on the
registry).

## Commands

```bash
npm run lint         # ESLint
npm run fix           # ESLint --fix
npm test              # Jest (217 tests)
npm run test:watch    # Jest --watchAll
npm run typecheck     # tsc --noEmit
npm run build         # tsup, outputs CJS + ESM + types to dist/
npm run build:watch   # tsup --watch
npm run verify        # lint + test + typecheck + build, in that order
```

Always run `npm run lint` before finishing any task.

## Release

```bash
npm run release:patch   # npm version patch && git push --follow-tags (or release:minor / release:major)
```

`preversion` runs `npm run verify` first. `prepublishOnly` runs `npm run build`. The `publish.yml`
workflow fires on `v*` tags and delegates to the shared reusable workflow
(`infinitetoken/Workflows/.github/workflows/npm-publish.yml@v1`) with `id-token: write` for OIDC
trusted publishing (no `NPM_TOKEN`). `ci.yml` runs on every PR and push to `main` via the shared
`npm-ci.yml` reusable workflow, which defaults to running `npm run verify`.

## Architecture

```
src/
  index.ts        - root exports barrel (pure, no React)
  aim.ts          - computeAimVector: drag-distance-based launch velocity (pull-and-release aim); AimResult
  direction.ts    - resolveSwipeDirection, flipDirection, isOppositeDirection, applyControlInversion, isEffectiveTurn; Direction type
  gravity.ts      - tilt angles from the gravity reading: TILT_AXIS_SIGNS (per-platform sign table),
                    resolveTiltPlatform, computeTiltAngles, averageTiltAngles (baseline), computeTiltVector
                    (sin of the angle difference over sin of full scale, magnitude capped);
                    GravityVector/TiltAngles/TiltAxisSigns/TiltPlatform types
  heldKeys.ts     - resolveHeldKeyTilt (held direction set to a unit vector) + rampHeldKeyTilt + HELD_KEY_RAMP_MS
  keyboard.ts     - resolveKeyDirection + KEY_SCHEMES (wasd/arrows/ijkl/numpad) + resolveSchemeDirection
                    (the numpad-aware entry point, see its own doc comment) + assignSeatScheme (two-seat
                    swap-on-conflict); DirectionKeyMap/KeyScheme types
  orientation.ts  - INTERFACE_ORIENTATION (expo-screen-orientation's enum numbers) + remapTiltToScreenAxes;
                    InterfaceOrientationLike type
  smoothing.ts    - applyRadialDeadZone (with rescale) + applyExponentialSmoothing (dt-based EMA)
  tap.ts          - isTap: tap-vs-drag classification by total drift distance
  throw.ts        - computeThrowVelocity: release-velocity-based launch velocity (flick throw)
  tilt/
    index.ts      - the ./tilt subpath's barrel
    useTilt.ts    - useTilt hook + DeviceMotionLike/DeviceMotionMeasurementLike/TiltStatus/UseTiltOptions/TiltHandle
    webDeviceMotion.ts - createWebDeviceMotion: a DeviceMotionLike on the window's devicemotion event
  keys/
    index.ts      - the ./keys subpath's barrel
    hidKeys.ts    - resolveHidKey: a USB HID usage and its characters to the web's key and code; KeyName
    useKeyEvents.ts - useKeyEvents + hasKeyEvents + KeyInput/UseKeyEventsOptions
    tellMac.ts    - as ./keys loads: tells @rific/core an iOS app on a Mac isn't touch-first
  interfaceOrientation/
    index.ts      - the ./interface-orientation subpath's barrel
    tilt.ts       - edgeDip, tiltToScreenAxes, and the tracker's own interfaceOrientationFromHold (not exported)
    trackInterfaceOrientation.ts - trackInterfaceOrientation + InterfaceOrientationTracker
  __mocks__/
    react-native.ts - Platform.OS, set per test, and the window's Dimensions
    expo-screen-orientation.ts - the enum, and turns a test fires
  __tests__/
    aim, direction, gravity, heldKeys, keyboard, orientation, smoothing, tap, throw, useTilt,
    webDeviceMotion, hidKeys, useKeyEvents, tellMac, interfaceOrientationEntry, interfaceOrientationTilt,
    trackInterfaceOrientation (.test.ts)
```

The root files are small pure functions with no shared internal state. Every exported function is
annotated `'worklet'` (Reanimated-safe - callable on the UI thread without a JS-thread hop). Until
2026-11-17 only `direction.ts` and the numeric tilt functions were; aim, throw, tap, the keyboard
functions, `resolveHeldKeyTilt` and `resolveTiltPlatform` got theirs then. The root
imports only `@tastic/core/math` (`length`, `normalize`, `scale`, `Vec2` - never the root barrel or its
React-dependent exports), which is what keeps it usable without `react` installed at the call-site.

`orientation.ts` has the one table of screen axes. `./interface-orientation`'s `tiltToScreenAxes` is it on two
angles. Until 2026-12-30 `@tastic/core` had that entry, with a second copy of the same table (landscape named
the same way in both, so no caller's signs changed when they became one).

## The keys subpath

Added 2026-12-30 (Jay approved it here, for every game): React Native has no key events on iOS, so the packs'
web keys did nothing in the iOS app on a Mac. `ios/TasticInputModule.swift` (Expo module `TasticInput`, set up
like `@tastic/profile`'s) adds an empty view that is the first responder while JS listens, and sends
`onKey` with the HID usage and characters. `hidKeys.ts` names them as the web's KeyboardEvent does, so the
key map stays in one place. The view is a responder, rather than GameController's `GCKeyboard`, because a press
nobody handles makes a Mac beep, and `GCKeyboard` has reports of not reaching iPad apps on a Mac.

- `src/keys/` finds the module on `globalThis.expo.modules`, so nothing here imports Expo; without it the hook
  does nothing.
- **Telling a Mac:** `tellMac.ts` calls `@rific/core`'s `setTouchPrimaryDevice(false)` as `./keys` loads, when the
  module's `isMac` is true. It runs on import, so it's in `package.json`'s `sideEffects`: left out, a production
  bundle drops it. An app that never imports `./keys` reads as touch on a Mac, with no keys to offer either.
- **Don't rename the module or `isMac`** without `useKeyEvents.ts` and `tellMac.ts`, which read them by name.
- **Never checked on a real Mac or a real keyboard yet.** Only a new native build can.

## The tilt subpath

`src/tilt/useTilt.ts` keeps all sample-rate state in one closure controller (`createTiltController`,
created once through `useState`'s initializer); `status` is the only React state, and samples never
re-render. The rules it implements (from Labyrinth's plan, section 9):

- Nothing is subscribed until `request()` goes through. Then subscribed while `enabled`, or while a
  request still waits for its first sample.
- `request()` calls `deviceMotion.requestPermissionsAsync()` **on web only**, synchronously and first
  (iOS Safari's user-gesture rule), and never gates on `isAvailableAsync()`. On native it skips it:
  expo-sensors' native `requestPermissionsAsync` asks for Motion & Fitness (iOS, CMPedometer) or
  ACTIVITY_RECOGNITION (Android 10+), which DeviceMotion doesn't need, and a refusal would wrongly read as
  denied. Resolves true on the first sample with finite x/y/z; `unavailable` after 1 s without one, or
  when `addListener` throws; `denied` on a refused web prompt.
- Native only: `setUpdateInterval(intervalMs)` on subscribe, `setUpdateInterval(restoreIntervalMs)` on
  teardown (the interval is global, and core's 100 ms vs Pong's 20 ms collided). Never on web, where
  expo-sensors only warns.
- Watchdog: 500 ms without a finite sample while `active` and subscribed sets `lost` and zeroes the
  vector. `lost` stays until `request()` is called again.
- `captureBaseline()` averages the last ~250 ms of samples (relative to the latest one).
- Per sample: sign table, angles, `computeTiltVector` (capped), EMA, remap to screen axes, dead zone,
  invert. `getVector()` returns a copy.

expo-sensors 58's `DeviceMotion.addListener` throws on web (the web module has no `addListener`), so on
web a consumer injects `createWebDeviceMotion()` (`src/tilt/webDeviceMotion.ts`) instead, created once at
module scope (a new object each render would resubscribe each render). It's built on the window's
`devicemotion` event:

- `requestPermissionsAsync()` calls `DeviceMotionEvent.requestPermission()` synchronously, first, as a
  method, where it exists (iOS Safari prompts only from inside the user's tap); `'granted'` reads as
  granted, anything else as not, and a rejection passes through (useTilt: `unavailable`). No permission
  API: granted.
- `isAvailableAsync()` is just whether `DeviceMotionEvent` exists; it never waits for an event.
- `addListener` passes `accelerationIncludingGravity` through raw, nulls included, with no sign flips
  (useTilt's `ios-web`/`android-web` rows do that) and no `orientation`.
- `setUpdateInterval` is a no-op.
- Nothing reads `window` or `DeviceMotionEvent` until called, so importing or creating it on native is
  harmless (`DeviceMotionEvent` is read off `globalThis`).

## Public API

From `src/index.ts`:

- `AimResult`, `computeAimVector` - drag-based aim (`aim.ts`)
- `applyControlInversion`, `Direction`, `flipDirection`, `isEffectiveTurn`, `isOppositeDirection`,
  `resolveSwipeDirection` - direction resolution and turn helpers (`direction.ts`)
- `assignSeatScheme`, `DirectionKeyMap`, `KEY_SCHEMES`, `KeyScheme`, `resolveKeyDirection`,
  `resolveSchemeDirection`: keyboard mapping and seat scheme assignment (`keyboard.ts`)
- `isTap` - tap detection (`tap.ts`)
- `computeThrowVelocity` - flick-throw velocity (`throw.ts`)
- `averageTiltAngles`, `computeTiltAngles`, `computeTiltVector`, `GravityVector`, `resolveTiltPlatform`,
  `TILT_AXIS_SIGNS`, `TiltAngles`, `TiltAxisSigns`, `TiltPlatform` - tilt angles and baseline (`gravity.ts`)
- `HELD_KEY_RAMP_MS`, `rampHeldKeyTilt`, `resolveHeldKeyTilt` - held-key tilt (`heldKeys.ts`)
- `INTERFACE_ORIENTATION`, `InterfaceOrientationLike`, `remapTiltToScreenAxes` - screen axes (`orientation.ts`)
- `applyExponentialSmoothing`, `applyRadialDeadZone` - smoothing and dead zone (`smoothing.ts`)

From `src/tilt/index.ts` (`@tastic/input/tilt`):

- `useTilt`, `UseTiltOptions`, `TiltHandle`, `TiltStatus`, `DeviceMotionLike`,
  `DeviceMotionMeasurementLike`, plus `InterfaceOrientationLike` re-exported from the root
- `DEFAULT_TILT_DEAD_ZONE` (0.02) and `DEFAULT_TILT_SMOOTHING_MS` (60): what `useTilt` uses when
  `deadZone` / `smoothingMs` are omitted (exported 2026-11-12 so Labyrinth's dev tuning overlay shows them)
- `createWebDeviceMotion` - the web source for `useTilt` (`webDeviceMotion.ts`)

From `src/interfaceOrientation/index.ts` (`@tastic/input/interface-orientation`): `edgeDip`, `tiltToScreenAxes`,
`trackInterfaceOrientation`, `InterfaceOrientationTracker`. Users: PuckTastic, Swirlio and TiltTastic.

Four entry points, each with `react-native` → raw source, `types`, `import`, `require` conditions (the same
shape as `@rific/feedback-press`'s `./audio`): `.` → `src/index.ts` / `dist/index.*`, and `./tilt` →
`src/tilt/index.ts` / `dist/tilt/index.*`, and `./keys` and `./interface-orientation` the same way. `tsup.config.cjs` lists all four.

## Peer Dependencies

- `@tastic/core` `>=0.10.0` - required, internal fleet package. 0.10.0 is the first release with the
  dependency-free `@tastic/core/math` entry, the only part of core this package imports.
- `react` `>=19.0.0` and `react-native` `>=0.76.0` - **optional**, needed only by the `./tilt` and `./keys` subpaths
  (`useState`/`useEffect`/`useMemo`, and `Platform.OS`), and `react-native` by `./interface-orientation`. The root
  never imports either.
- `@rific/core` `>=0.6.0` - **optional**, needed only by `./keys` (`setTouchPrimaryDevice`).
- `expo-screen-orientation` `>=58.0.0` - **optional**, needed only by `./interface-orientation`.

expo-sensors is deliberately not a peer, and `./tilt` doesn't need expo-screen-orientation: `useTilt` takes the
DeviceMotion module injected (`DeviceMotionLike` mirrors the part it calls) and an orientation getter, and
`InterfaceOrientationLike` mirrors expo-screen-orientation's enum numbers.

`react`, `react-dom`, `react-native`, `@types/react` and `@testing-library/{react,dom}` are
devDependencies for the hook's types and tests.

## Testing

- Framework: Jest (`@infinitetoken/jest-config/react-native`), jsdom test environment
- 217 tests across 17 suites
- `useTilt` is tested with `@testing-library/react`'s `renderHook`, Jest fake timers (which also fake
  `performance.now`, the hook's clock) and a fake `deviceMotion` that records listeners and emits
  readings built from a hold (how far the bottom and right edges dip, the angles `computeTiltAngles`
  reads; a hold where both are steep throws, since it can't exist)
- `createWebDeviceMotion` is tested against jsdom's real `window` events (a plain `Event` carrying
  `accelerationIncludingGravity`) and a fake `DeviceMotionEvent` installed on `globalThis` per test
  (jsdom has none), plus an end-to-end run through `useTilt` on web
- Two local mocks, mapped in `jest.config.cjs`: `src/__mocks__/react-native.ts` (a mutable `Platform.OS` and the
  window), since real react-native is Flow source this ts-jest-only config can't load, and
  `src/__mocks__/expo-screen-orientation.ts`, whose built entry is ESM
- `jest.config.cjs` also overrides `collectCoverageFrom` to exclude the subpaths' barrels (pure
  re-exports, like the root barrel the preset already excludes)
- Coverage: 100% lines and branches; functions 98% (the one miss is the subscription record's
  placeholder `remove` before `addListener` returns)
- The preset's `testEnvironmentOptions.customExportConditions: []` keeps jsdom from resolving
  `@tastic/core`'s `browser` condition (raw `src/` TypeScript inside `node_modules`)

## Roll is the right edge's dip (2026-11-15)

`computeTiltAngles`' roll was `atan2(x, z)`, an Euler roll with the singularity of DeviceMotion's `gamma`:
held upright `z` is near 0, so it swung tens of degrees on a tremor, and past vertical it jumped by 180,
which flipped left and right against a baseline caught on the other side (PuckTastic's paddle pinned at
one end on Jay's Android, the same day, from `gamma`; `@tastic/core` gained `edgeDip` for that). Roll is
now `atan2(x, hypot(y, z))`, the right edge's dip, the same form as pitch. Released in 0.5.0, the first
release with the tilt math and the `./tilt` subpath (`useTilt`, `createWebDeviceMotion`), with the dev
dependency on `@tastic/core` raised to ^0.17.0 (the peer stays `>=0.10.0`: only `./math` is used).

- **Baseline and full scale, checked:** both angles are within +-90 now, so `averageTiltAngles` is a plain
  mean (the circular mean only existed for roll's +-180 seam, which can't be reached any more).
  `computeTiltVector`'s `sin(angle - baseline)` still reaches full scale from any hold where neither edge
  points straight down, and a baseline caught past vertical now steers the right way once the phone is
  lowered.
- **Feel change for Labyrinth:** each dip is what a marble on the screen feels along that edge, so a turn
  about the long axis from a pitched hold moves roll by about `cos(pitch)` of the turn. From a 45 degree
  hold a 25 degree turn reaches 71% of a 25 degree full scale (it took 100% before); it takes a real 25
  degree dip of the right edge. Labyrinth's `FULL_SCALE_TILT_DEG` is for Feel Gate 1 to settle.
- **Known limit, unchanged in kind:** each dip loses sensitivity as its own edge nears straight down
  (`asin` near 90). Pitch always had this held upright in portrait (tipping toward or away reads the same
  way); roll now has it only with the device's right or left edge straight down (a landscape hold of a
  portrait-only app, or an upright landscape iPad). Fixing both would mean a baseline frame (turning each
  reading by the baseline's own tilt) instead of angle differences.
- Tests: `gravity.test.ts` reads the dip from flat to 89 degrees, either side of vertical, on a tremor held
  upright, a baseline caught at vertical, a baseline caught past vertical steering both ways, and a long
  axis turn from 45 degrees as `cos(45)` of full scale (16 of its 40 fail on the old roll). The
  `useTilt`/`webDeviceMotion` tests build readings from the two dips now; the diagonal cap test moved to
  a hold that exists.

## `edgeDip`: tilt held upright (2026-11-15, moved here from `@tastic/core` on 2026-12-30)

Jay, on his Android: PuckTastic's tilt steering pushed the paddle to one side and then it never moved again. DeviceMotion's `rotation.gamma` is an Euler roll on both platforms, `atan2(-up.x, up.z)` for the up vector in the device's frame (Android's `getOrientation`, iOS's `CMAttitude.roll`). Held upright `up.z` is near 0, so `gamma` swings tens of degrees on a tremor, and past vertical it jumps by 180. PuckTastic fixed it first (its commit c36a589); `@tastic/core` 0.17.0 took the fix from there.

- **`edgeDip(beta, gamma)`** (`src/interfaceOrientation/tilt.ts`, exported from `./interface-orientation`): `asin(clamp(sin(gamma) cos(beta), -1, 1))`, the right edge's dip below the horizon (`-up.x`). Continuous at every hold, `gamma` exactly lying flat. Callers pass it to `tiltToScreenAxes` in place of `gamma`, whose first parameter is now named `dip`. `tiltToScreenAxes` stays a pure axis mapping (it can't fix gamma alone: the fix needs beta too, and a caller may calibrate on the raw angles).
- **README**, "Tilt on a turned screen": the example passes `edgeDip(rotation.beta, rotation.gamma)` and says why.
- **Users:** PuckTastic (`shared/paddleGame/utils/tiltInput.ts`) and Swirlio (`useTiltGravityCenter.ts`). Labyrinth reads tilt through this package's own gravity vector, which had the same singularity in `computeTiltAngles`' roll, fixed there the same day.
- Tests: `interfaceOrientationTilt.test.ts` builds what both platforms report from a hold (the right edge's dip, the top edge's raise, the screen facing up or past vertical, PuckTastic's `reported()`): the dip read back from flat to 89.9 degrees raised and lowered, either side of vertical where `gamma` jumps (by 180 for a level hold), a tremor held upright, and an edge straight down without `NaN` (10 of them fail with raw `gamma` in its place). `interfaceOrientationEntry.test.ts` lists `edgeDip` in the entry's exports.

## Code Style

Enforced by ESLint + Prettier (`eslint.config.cjs` is a bare
`module.exports = require('@infinitetoken/eslint-config/react-native')` - no local overrides).

**Prettier config:**
- Single quotes, JSX single quotes
- No semicolons
- No trailing commas
- Print width: 1000 (effectively disabled)

**ESLint rules (warnings unless noted):**
- `simple-import-sort/imports`, `simple-import-sort/exports`
- `no-console`
- `@typescript-eslint/no-unused-vars` - `varsIgnorePattern`/`argsIgnorePattern`/`caughtErrorsIgnorePattern: '^_'`
- `@typescript-eslint/no-require-imports` - off
- `react-native/no-inline-styles`, `react-native/no-unused-styles` - apply even though `src/` has no
  React Native code, since the repo uses the `react-native` preset rather than the plainer
  `npm-package` one
- `react-native/no-raw-text` - off
- `react-hooks/rules-of-hooks` - error, not a warning (rest of the fleet's convention)
- `react-hooks/exhaustive-deps`, `react-hooks/refs`, `react-hooks/immutability`,
  `react-hooks/preserve-manual-memoization`, `react-hooks/set-state-in-effect`
- `package-json/order-properties`, `package-json/sort-collections` - on `package.json` only
- `@typescript-eslint/no-explicit-any` - on in `src/`, off in `__tests__/`/`__mocks__/` (moot here:
  nothing in `src/` currently uses `any`)

The base config's own ignore list (`dist/**`, `node_modules/**`, `lib/**`, `coverage/**`, `**/*.js`,
`**/*.mjs`, `.claude/worktrees/**`, `.yalc/**`) does **not** cover `**/*.cjs` - so `eslint.config.cjs`,
`jest.config.cjs`, and `tsup.config.cjs` are themselves linted.
