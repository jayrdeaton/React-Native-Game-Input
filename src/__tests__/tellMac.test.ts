const mockSet = jest.fn()
jest.mock('@rific/core', () => ({ setTouchPrimaryDevice: (touch: boolean) => mockSet(touch) }))

const globals = globalThis as { expo?: unknown }
const loadKeys = () => jest.isolateModules(() => void require('../keys'))

afterEach(() => {
  mockSet.mockClear()
  delete globals.expo
})

describe('what ./keys tells @rific/core as it loads', () => {
  it("says the iOS app on a Mac isn't touch-first", () => {
    globals.expo = { modules: { TasticInput: { isMac: true } } }
    loadKeys()
    expect(mockSet.mock.calls).toEqual([[false]])
  })

  it.each([
    ['on an iPhone or iPad', { modules: { TasticInput: { isMac: false } } }],
    ['with no native module (Android, or an older build)', { modules: {} }],
    ['with no Expo (the web)', undefined]
  ])('says nothing %s', (_where, expo) => {
    if (expo) globals.expo = expo
    loadKeys()
    expect(mockSet).not.toHaveBeenCalled()
  })
})
