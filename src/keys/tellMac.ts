import { setTouchPrimaryDevice } from '@rific/core'

// An iOS app running on a Mac is a computer with a keyboard, and only native code can tell one from an iPad. This package's module can, so
// it tells @rific/core as ./keys loads, and useIsTouchPrimaryDevice reads false there. An app without the module reads as touch on a Mac.
const modules = (globalThis as { expo?: { modules?: { TasticInput?: { isMac?: boolean } } } }).expo?.modules
if (modules?.TasticInput?.isMac) setTouchPrimaryDevice(false)
