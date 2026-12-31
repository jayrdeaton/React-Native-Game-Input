import { renderHook } from '@testing-library/react'
import { Platform } from 'react-native'

import { hasKeyEvents, type KeyInput, useKeyEvents } from '../keys'

type NativeKey = { type: 'down' | 'up'; usage: number; characters: string }

const globals = globalThis as { expo?: unknown }
const W = { usage: 26, characters: 'w' }
const UP = { usage: 82, characters: 'UIKeyInputUpArrow' }

function installNative() {
  const listeners = new Set<(key: NativeKey) => void>()
  globals.expo = {
    modules: {
      TasticInput: {
        addListener: (_event: string, listener: (key: NativeKey) => void) => {
          listeners.add(listener)
          return { remove: () => listeners.delete(listener) }
        }
      }
    }
  }
  return { listeners, send: (key: NativeKey) => listeners.forEach((listener) => listener(key)) }
}

function listen(enabled = true) {
  const onKeyDown = jest.fn<void, [KeyInput]>()
  const onKeyUp = jest.fn<void, [KeyInput]>()
  const hook = renderHook((props: { enabled: boolean }) => useKeyEvents({ ...props, onKeyDown, onKeyUp }), { initialProps: { enabled } })
  const codes = (mock: typeof onKeyDown) => mock.mock.calls.map(([event]) => event.code)
  return { ...hook, onKeyDown, onKeyUp, downs: () => codes(onKeyDown), ups: () => codes(onKeyUp) }
}

afterEach(() => {
  Platform.OS = 'ios'
  delete globals.expo
})

describe('useKeyEvents in the iOS app', () => {
  it('reports several keys held at once, each coming up on its own', () => {
    const native = installNative()
    const { downs, ups } = listen()
    native.send({ type: 'down', ...W })
    native.send({ type: 'down', ...UP })
    expect(downs()).toEqual(['KeyW', 'ArrowUp'])
    expect(ups()).toEqual([])
    native.send({ type: 'up', ...W })
    expect(ups()).toEqual(['KeyW'])
  })

  it('listens only while enabled, and lets go of held keys when it stops', () => {
    const native = installNative()
    const { rerender, downs, ups } = listen(false)
    expect(native.listeners.size).toBe(0)
    rerender({ enabled: true })
    native.send({ type: 'down', ...W })
    rerender({ enabled: false })
    expect(native.listeners.size).toBe(0)
    expect(downs()).toEqual(['KeyW'])
    expect(ups()).toEqual(['KeyW'])
  })

  it('keeps one listener across renders and stops on unmount', () => {
    const native = installNative()
    const { rerender, unmount } = listen()
    const [first] = native.listeners
    rerender({ enabled: true })
    expect([...native.listeners]).toEqual([first])
    unmount()
    expect(native.listeners.size).toBe(0)
  })

  it('skips keys it has no name for', () => {
    const native = installNative()
    const { downs } = listen()
    native.send({ type: 'down', usage: 58, characters: 'UIKeyInputF1' })
    expect(downs()).toEqual([])
  })

  it('does nothing without the native module', () => {
    expect(hasKeyEvents()).toBe(false)
    expect(() => listen().unmount()).not.toThrow()
    installNative()
    expect(hasKeyEvents()).toBe(true)
  })
})

describe('useKeyEvents on the web', () => {
  beforeEach(() => {
    Platform.OS = 'web'
  })

  it("passes the browser's own events through, repeats included", () => {
    const { onKeyDown, onKeyUp } = listen()
    const down = new KeyboardEvent('keydown', { key: 'w', code: 'KeyW', repeat: true, cancelable: true })
    window.dispatchEvent(down)
    expect(onKeyDown).toHaveBeenCalledWith(down)
    onKeyDown.mock.calls[0][0].preventDefault()
    expect(down.defaultPrevented).toBe(true)
    window.dispatchEvent(new KeyboardEvent('keyup', { key: 'w', code: 'KeyW' }))
    expect(onKeyUp).toHaveBeenCalledTimes(1)
  })

  it('lets go of held keys when the window loses focus', () => {
    const { ups } = listen()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', code: 'KeyW' }))
    window.dispatchEvent(new Event('blur'))
    expect(ups()).toEqual(['KeyW'])
  })

  it('stops on unmount', () => {
    const { unmount, onKeyDown } = listen()
    unmount()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'w', code: 'KeyW' }))
    expect(onKeyDown).not.toHaveBeenCalled()
  })
})
