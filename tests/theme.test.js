import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { saveConsent } from '../src/composables/useConsent.js'
import { initTheme, useTheme } from '../src/composables/useTheme.js'

const system = new EventTarget()
const saved = new Map()
const root = {
  dataset: {},
  classList: { toggle(name, enabled) { root[name] = enabled } }
}
const {
  palettes, displayModes, visualStyles, currentTheme, displayMode, visualStyle, isDark,
  setTheme, setDisplayMode, setVisualStyle, resetAppearance
} = useTheme()

beforeEach(() => {
  saved.clear()
  system.matches = false
  globalThis.window = { matchMedia: () => system }
  globalThis.document = { documentElement: root }
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => saved.get(key), setItem: (key, value) => saved.set(key, value) }
  })
  saveConsent({ preferences: true, account: true })
})

function checkAppearance(theme, mode, dark, style = 'glass') {
  assert.equal(currentTheme.value, theme)
  assert.equal(root.dataset.theme, theme)
  assert.equal(displayMode.value, mode)
  assert.equal(visualStyle.value, style)
  assert.equal(root.dataset.visualStyle, style)
  assert.equal(isDark.value, dark)
  assert.equal(root.dark, dark)
}

test('首次访问用雾透玻璃和薄荷晴湾，已保存的原版和本草绿仍然有效', () => {
  initTheme()
  checkAppearance('lagoon', 'system', false, 'glass')
  saved.set('tcmseek-theme', 'herbal')
  saved.set('tcmseek-visual-style', 'default')
  initTheme()
  checkAppearance('herbal', 'system', false, 'default')
})

test('旧版只保存了配色时，沿用该配色并默认跟随系统', () => {
  saved.set('tcmseek-theme', 'perilla')
  system.matches = true
  initTheme()
  checkAppearance('perilla', 'system', true)
  system.matches = false
  system.dispatchEvent(new Event('change'))
  checkAppearance('perilla', 'system', false)
  assert.equal(saved.has('tcmseek-display-mode'), false)
  assert.equal(saved.has('tcmseek-visual-style'), false)
})

test('切换风格不更改原有配色或模式，刷新后恢复，重置后清除选择', () => {
  saved.set('tcmseek-theme', 'iris')
  saved.set('tcmseek-display-mode', 'dark')
  initTheme()
  checkAppearance('iris', 'dark', true)
  setVisualStyle('default')
  checkAppearance('iris', 'dark', true, 'default')
  assert.equal(saved.get('tcmseek-visual-style'), 'default')
  initTheme()
  checkAppearance('iris', 'dark', true, 'default')
  resetAppearance()
  checkAppearance('lagoon', 'system', false)
  initTheme()
  checkAppearance('lagoon', 'system', false)
})

test('所有配色、显示模式和视觉风格独立切换，系统变化只影响跟随系统模式', () => {
  initTheme()
  assert.deepEqual(palettes.gradients, ['lagoon', 'iris', 'wisteria', 'artemisia', 'ocean', 'paper'])
  assert.deepEqual(visualStyles, ['default', 'glass', 'cel', 'linear', 'dashboard', 'glassmorphism'])
  for (const style of visualStyles) {
    setVisualStyle(style)
    for (const mode of displayModes) {
      setDisplayMode(mode)
      for (const theme of Object.values(palettes).flat()) {
        setTheme(theme)
        checkAppearance(theme, mode, mode === 'dark', style)
        initTheme()
        system.matches = true
        system.dispatchEvent(new Event('change'))
        checkAppearance(theme, mode, mode !== 'light', style)
        system.matches = false
        system.dispatchEvent(new Event('change'))
        checkAppearance(theme, mode, mode === 'dark', style)
      }
    }
  }
})

test('Linear 独立使用深色，切换风格时恢复原模式，重置后回到暗色起点', () => {
  initTheme()
  setDisplayMode('light')
  setVisualStyle('linear')
  checkAppearance('lagoon', 'dark', true, 'linear')
  setDisplayMode('system')
  initTheme()
  checkAppearance('lagoon', 'system', false, 'linear')
  setVisualStyle('dashboard')
  checkAppearance('lagoon', 'light', false, 'dashboard')
  resetAppearance()
  setVisualStyle('linear')
  checkAppearance('lagoon', 'dark', true, 'linear')
})

test('非法偏好回退到默认值，禁用存储时仍可在当前页面切换', () => {
  saved.set('tcmseek-theme', 'invalid')
  saved.set('tcmseek-display-mode', 'invalid')
  saved.set('tcmseek-visual-style', 'invalid')
  initTheme()
  checkAppearance('lagoon', 'system', false)
  Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('blocked') } })
  initTheme()
  setTheme('herbal')
  setDisplayMode('dark')
  setVisualStyle('cel')
  setTheme('invalid')
  setDisplayMode('invalid')
  setVisualStyle('invalid')
  checkAppearance('herbal', 'dark', true, 'cel')
})
