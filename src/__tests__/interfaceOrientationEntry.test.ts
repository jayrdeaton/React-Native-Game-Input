import { readdirSync, readFileSync } from 'fs'
import { join } from 'path'

import * as interfaceOrientation from '../interfaceOrientation'

const SRC = join(__dirname, '..')

describe('@tastic/input/interface-orientation', () => {
  it('exposes the tilt helpers and the tracker', () => {
    expect(Object.keys(interfaceOrientation).sort()).toEqual(['edgeDip', 'tiltToScreenAxes', 'trackInterfaceOrientation'])
  })

  // expo-screen-orientation is an optional peer, so nothing any other entry loads may reach it.
  it('is reachable from no other entry', () => {
    for (const folder of ['.', 'keys', 'tilt'])
      for (const file of readdirSync(join(SRC, folder)).filter((name) => name.endsWith('.ts'))) {
        expect(readFileSync(join(SRC, folder, file), 'utf8')).not.toMatch(/from '(expo-screen-orientation|.*\/interfaceOrientation.*)'/)
      }
  })
})
