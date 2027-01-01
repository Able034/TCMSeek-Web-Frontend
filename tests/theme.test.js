import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { initTheme, useTheme } from '../src/composables/useTheme.js'

const system = new EventTarget()
const saved = new Map()
const root = {
  dataset: {},
  classList: { toggle(name, enabled) { root[name] = enabled } }
}
const { palettes, displayModes, currentTheme, displayMode, isDark, setTheme, setDisplayMode, resetAppearance } = useTheme()

beforeEach(() => {
  saved.clear()
  system.matches = false
  globalThis.window = { matchMedia: () => system }
  globalThis.document = { documentElement: root }
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value) }
  })
})

function checkAppearance(theme, mode, dark) {
  assert.equal(currentTheme.value, theme)
  assert.equal(root.dataset.theme, theme)
  assert.equal(displayMode.value, mode)
  assert.equal(isDark.value, dark)
  assert.equal(root.dark, dark)
}

test('旧版只保存了配色时，沿用该配色并默认跟随系统', () => {
  saved.set('tcmseek-theme', 'perilla')
  system.matches = true
  initTheme()
  checkAppearance('perilla', 'system', true)
  system.matches = false
  system.dispatchEvent(new Event('change'))
  checkAppearance('perilla', 'system', false)
  assert.equal(saved.has('tcmseek-display-mode'), false)
})

test('所有配色与显示模式可独立切换和恢复，显式选择不受系统变化影响', () => {
  initTheme()
  for (const mode of displayModes) {
    setDisplayMode(mode)
    for (const theme of Object.values(palettes).flat()) {
      setTheme(theme)
      checkAppearance(theme, mode, mode === 'dark')
      initTheme()
      system.matches = true
      system.dispatchEvent(new Event('change'))
      checkAppearance(theme, mode, mode !== 'light')
      system.matches = false
      system.dispatchEvent(new Event('change'))
      checkAppearance(theme, mode, mode === 'dark')
    }
  }
  setDisplayMode('dark')
  resetAppearance()
  initTheme()
  checkAppearance('herbal', 'system', false)
})

test('非法偏好回退到默认值，禁用存储时仍可在当前页面切换', () => {
  saved.set('tcmseek-theme', 'invalid')
  saved.set('tcmseek-display-mode', 'invalid')
  initTheme()
  checkAppearance('herbal', 'system', false)
  Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('blocked') } })
  initTheme()
  setTheme('lagoon')
  setDisplayMode('dark')
  setTheme('invalid')
  setDisplayMode('invalid')
  checkAppearance('lagoon', 'dark', true)
})
