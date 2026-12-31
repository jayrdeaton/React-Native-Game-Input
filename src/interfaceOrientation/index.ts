// `@tastic/input/interface-orientation`: turning DeviceMotion tilt into the axes of a screen the OS has turned. Its own entry because it
// imports expo-screen-orientation (an optional peer), which neither the root nor ./tilt may load for apps that don't install it. It was
// @tastic/core's until 2026-12-30.
export { edgeDip, tiltToScreenAxes } from './tilt'
export { type InterfaceOrientationTracker, trackInterfaceOrientation } from './trackInterfaceOrientation'
