// Names a hardware key the way the web's KeyboardEvent does, from what UIKit reports for it: its USB HID
// usage (UIKey.keyCode, the physical key) and the characters it types (UIKey.characters, which follow the
// keyboard's layout). So one key map, matched on `key` and `code`, serves the web and the native app.

export interface KeyName {
  key: string
  code: string
}

// Keys whose `key` is a name on the web, not what they type. UIKit reports some of these as characters
// too (UIKeyInputUpArrow, a carriage return), which are never passed on.
const NAMED: Record<number, KeyName> = {
  40: { key: 'Enter', code: 'Enter' },
  41: { key: 'Escape', code: 'Escape' },
  42: { key: 'Backspace', code: 'Backspace' },
  43: { key: 'Tab', code: 'Tab' },
  44: { key: ' ', code: 'Space' },
  57: { key: 'CapsLock', code: 'CapsLock' },
  74: { key: 'Home', code: 'Home' },
  75: { key: 'PageUp', code: 'PageUp' },
  76: { key: 'Delete', code: 'Delete' },
  77: { key: 'End', code: 'End' },
  78: { key: 'PageDown', code: 'PageDown' },
  79: { key: 'ArrowRight', code: 'ArrowRight' },
  80: { key: 'ArrowLeft', code: 'ArrowLeft' },
  81: { key: 'ArrowDown', code: 'ArrowDown' },
  82: { key: 'ArrowUp', code: 'ArrowUp' },
  88: { key: 'Enter', code: 'NumpadEnter' },
  224: { key: 'Control', code: 'ControlLeft' },
  225: { key: 'Shift', code: 'ShiftLeft' },
  226: { key: 'Alt', code: 'AltLeft' },
  227: { key: 'Meta', code: 'MetaLeft' },
  228: { key: 'Control', code: 'ControlRight' },
  229: { key: 'Shift', code: 'ShiftRight' },
  230: { key: 'Alt', code: 'AltRight' },
  231: { key: 'Meta', code: 'MetaRight' }
}

// Keys that type a character, beside the letters, digits and numpad digits: their `code`, and what they
// type on a US keyboard, for when UIKit reports no characters.
const TYPED: Record<number, KeyName> = {
  45: { key: '-', code: 'Minus' },
  46: { key: '=', code: 'Equal' },
  47: { key: '[', code: 'BracketLeft' },
  48: { key: ']', code: 'BracketRight' },
  49: { key: '\\', code: 'Backslash' },
  51: { key: ';', code: 'Semicolon' },
  52: { key: "'", code: 'Quote' },
  53: { key: '`', code: 'Backquote' },
  54: { key: ',', code: 'Comma' },
  55: { key: '.', code: 'Period' },
  56: { key: '/', code: 'Slash' },
  84: { key: '/', code: 'NumpadDivide' },
  85: { key: '*', code: 'NumpadMultiply' },
  86: { key: '-', code: 'NumpadSubtract' },
  87: { key: '+', code: 'NumpadAdd' },
  99: { key: '.', code: 'NumpadDecimal' }
}

function typedKey(usage: number): KeyName | null {
  if (usage >= 4 && usage <= 29) {
    const letter = String.fromCharCode(97 + usage - 4)
    return { key: letter, code: `Key${letter.toUpperCase()}` }
  }
  // 1 to 9, then 0.
  if (usage >= 30 && usage <= 39) return { key: String((usage - 29) % 10), code: `Digit${(usage - 29) % 10}` }
  if (usage >= 89 && usage <= 98) return { key: String((usage - 88) % 10), code: `Numpad${(usage - 88) % 10}` }
  return TYPED[usage] ?? null
}

// Null for a key with no name here (a function or media key).
export function resolveHidKey(usage: number, characters: string): KeyName | null {
  const named = NAMED[usage]
  if (named) return named
  const typed = typedKey(usage)
  return typed && { key: characters || typed.key, code: typed.code }
}
