import { KEY_SCHEMES, type KeyScheme, resolveSchemeDirection } from '../keyboard'
import { resolveHidKey } from '../keys'

// What UIKit reports for each preset's up, left, down and right.
const HID: Record<KeyScheme, [usage: number, characters: string][]> = {
  wasd: [
    [26, 'w'],
    [4, 'a'],
    [22, 's'],
    [7, 'd']
  ],
  arrows: [
    [82, 'UIKeyInputUpArrow'],
    [80, 'UIKeyInputLeftArrow'],
    [81, 'UIKeyInputDownArrow'],
    [79, 'UIKeyInputRightArrow']
  ],
  ijkl: [
    [12, 'i'],
    [13, 'j'],
    [14, 'k'],
    [15, 'l']
  ],
  numpad: [
    [96, '8'],
    [92, '4'],
    [90, '2'],
    [94, '6']
  ]
}

describe('resolveHidKey', () => {
  it.each(Object.keys(KEY_SCHEMES) as KeyScheme[])('steers the same with %s as on the web', (scheme) => {
    expect(HID[scheme].map(([usage, characters]) => resolveSchemeDirection(resolveHidKey(usage, characters)!, scheme))).toEqual(['up', 'left', 'down', 'right'])
  })

  it('names Space and both Enters as the web does', () => {
    expect(resolveHidKey(44, ' ')).toEqual({ key: ' ', code: 'Space' })
    expect(resolveHidKey(40, '\r')).toEqual({ key: 'Enter', code: 'Enter' })
    expect(resolveHidKey(88, '\u0003')).toEqual({ key: 'Enter', code: 'NumpadEnter' })
  })

  it('tells the top row from the numpad, 0 included', () => {
    expect([30, 38, 39].map((usage) => resolveHidKey(usage, '')?.code)).toEqual(['Digit1', 'Digit9', 'Digit0'])
    expect([89, 97, 98].map((usage) => resolveHidKey(usage, '')?.code)).toEqual(['Numpad1', 'Numpad9', 'Numpad0'])
  })

  it("follows the keyboard's layout and Shift in key, and the physical key in code", () => {
    expect(resolveHidKey(26, 'z')).toEqual({ key: 'z', code: 'KeyW' })
    expect(resolveHidKey(26, 'W')).toEqual({ key: 'W', code: 'KeyW' })
  })

  it('falls back to the US character when none is reported', () => {
    expect(resolveHidKey(29, '')).toEqual({ key: 'z', code: 'KeyZ' })
    expect(resolveHidKey(56, '')).toEqual({ key: '/', code: 'Slash' })
  })

  it('has nothing for a key it does not know', () => {
    expect(resolveHidKey(58, 'UIKeyInputF1')).toBeNull()
  })
})
