// `@tastic/input/keys`: the hardware keyboard as a React hook, the same on the web and in the iOS app. Its
// own entry for the reason ./tilt is: it imports react and react-native, which the root must not load.
export { type KeyName, resolveHidKey } from './hidKeys'
export { hasKeyEvents, type KeyInput, useKeyEvents, type UseKeyEventsOptions } from './useKeyEvents'
