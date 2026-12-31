import './tellMac'

import { useEffect, useRef } from 'react'
import { Platform } from 'react-native'

import { resolveHidKey } from './hidKeys'

// A key going down or coming up: the parts of the web's KeyboardEvent that resolveKeyDirection and
// resolveSchemeDirection read, the same on every platform.
export interface KeyInput {
  key: string
  code: string
  // The web repeats a held key's keydown. The native app sends one.
  repeat: boolean
  // Keeps the browser from scrolling or clicking with a key the game used. Does nothing in the native app,
  // where a key goes nowhere else while a game is listening.
  preventDefault: () => void
}

export interface UseKeyEventsOptions {
  // Listens only while true: turn it off whenever play stops, so menus and text fields get their keys.
  enabled: boolean
  onKeyDown?: (event: KeyInput) => void
  onKeyUp?: (event: KeyInput) => void
}

interface NativeKey {
  type: 'down' | 'up'
  usage: number
  characters: string
}

interface TasticInputModule {
  addListener: (event: 'onKey', listener: (key: NativeKey) => void) => { remove: () => void }
}

// Read off Expo's own registry, so this entry imports nothing from Expo. Missing on Android, on the web,
// and in an iOS build made before this package had native code: keys do nothing there, and touch still works.
function nativeKeys(): TasticInputModule | undefined {
  return (globalThis as { expo?: { modules?: { TasticInput?: TasticInputModule } } }).expo?.modules?.TasticInput
}

// Whether key events can arrive here at all: the web, and an iOS app (on an iPhone, iPad or Mac). Not
// whether a keyboard is attached.
export function hasKeyEvents(): boolean {
  return Platform.OS === 'web' || !!nativeKeys()
}

const nothing = () => undefined

// The hardware keyboard, on the web and in the iOS app (a Mac's, or one attached to an iPad): each key as it
// goes down and comes up, any number at once. The callbacks are read as each key arrives, so they can be new
// every render. Keys still down when listening stops, or when the browser window loses focus, come up then,
// so a held key can't stick.
export function useKeyEvents({ enabled, onKeyDown, onKeyUp }: UseKeyEventsOptions): void {
  const latest = useRef({ onKeyDown, onKeyUp })
  useEffect(() => {
    latest.current = { onKeyDown, onKeyUp }
  })

  useEffect(() => {
    if (!enabled) return
    const held = new Map<string, KeyInput>()
    const down = (event: KeyInput) => {
      held.set(event.code, { key: event.key, code: event.code, repeat: false, preventDefault: nothing })
      latest.current.onKeyDown?.(event)
    }
    const up = (event: KeyInput) => {
      held.delete(event.code)
      latest.current.onKeyUp?.(event)
    }
    const releaseAll = () => {
      for (const event of [...held.values()]) up(event)
    }

    if (Platform.OS === 'web') {
      window.addEventListener('keydown', down)
      window.addEventListener('keyup', up)
      window.addEventListener('blur', releaseAll)
      return () => {
        window.removeEventListener('keydown', down)
        window.removeEventListener('keyup', up)
        window.removeEventListener('blur', releaseAll)
        releaseAll()
      }
    }

    const subscription = nativeKeys()?.addListener('onKey', ({ type, usage, characters }) => {
      const name = resolveHidKey(usage, characters)
      if (!name) return
      const event = { ...name, repeat: false, preventDefault: nothing }
      if (type === 'down') down(event)
      else up(event)
    })
    return () => {
      subscription?.remove()
      releaseAll()
    }
  }, [enabled])
}
