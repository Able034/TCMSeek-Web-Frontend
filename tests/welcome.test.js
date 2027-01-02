import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import { saveConsent, syncConsent } from '../src/composables/useConsent.js'
import { initTheme, saveAppearance, useTheme } from '../src/composables/useTheme.js'
import { markWelcomePlayed, shouldPlayWelcome } from '../src/welcome/playback.js'
import { compose } from '../src/welcome/scene.js'

const { welcomeModes, welcomeMode, setWelcomeMode, resetAppearance } = useTheme()
const saved = new Map()
const dayKey = 'tcmseek-welcome-day'
const modeKey = 'tcmseek-welcome-mode'
const tonight = new Date(2026, 11, 31, 23, 59)
const tomorrow = new Date(2027, 0, 1, 0, 1)
const play = options => shouldPlayWelcome({ mode: welcomeMode.value, navigationType: 'navigate', now: tonight, ...options })

beforeEach(() => {
  globalThis.window = {}
  globalThis.document = { documentElement: { dataset: {}, classList: { toggle() {} } } }
  globalThis.localStorage = {
    getItem: key => saved.get(key) ?? null,
    setItem: (key, value) => saved.set(key, value),
    removeItem: key => saved.delete(key)
  }
  saved.clear()
  syncConsent({ key: null })
  initTheme()
})

test('默认每日首次按本地午夜切换，跳过后也不会在当天再播放', () => {
  assert.equal(welcomeMode.value, 'daily')
  assert.equal(play(), true)
  markWelcomePlayed(tonight)
  assert.equal(play(), false)
  assert.equal(saved.size, 0)
  saveConsent({ preferences: true, account: false })
  saveAppearance()
  assert.equal(saved.get(dayKey), '2026-12-31')
  assert.equal(play(), false)
  assert.equal(play({ now: tomorrow }), true)
  markWelcomePlayed(tomorrow)
  assert.equal(saved.get(dayKey), '2027-01-01')
  assert.equal(play({ now: tomorrow }), false)
})

test('每次启动、仅首次访问、关闭互相独立；恢复外观不抹去今天的播放记录', () => {
  saveConsent({ preferences: true, account: false })
  setWelcomeMode('off')
  assert.equal(play(), false)
  setWelcomeMode('once')
  assert.equal(play(), true)
  markWelcomePlayed(tonight)
  initTheme()
  assert.equal(welcomeMode.value, 'once')
  assert.equal(play({ now: tomorrow }), false)
  setWelcomeMode('always')
  assert.equal(play(), true)
  resetAppearance()
  assert.equal(saved.get(modeKey), 'daily')
  assert.equal(play(), false)
})

test('刷新、历史导航和减少动态效果优先于任意播放频率', () => {
  for (const mode of welcomeModes) {
    assert.equal(play({ mode, navigationType: 'reload' }), false)
    assert.equal(play({ mode, navigationType: 'back_forward' }), false)
    assert.equal(play({ mode, reducedMotion: true }), false)
  }
  assert.equal(saved.size, 0)
})

test('授权后才保存播放偏好，撤回时清除两项且不再自动播放', () => {
  setWelcomeMode('always')
  markWelcomePlayed(tonight)
  assert.equal(saved.size, 0)
  saveConsent({ preferences: true, account: false })
  saveAppearance()
  assert.equal(saved.get(modeKey), 'always')
  assert.equal(saved.get(dayKey), '2026-12-31')
  saveConsent({ preferences: false, account: false })
  assert.equal(saved.has(modeKey), false)
  assert.equal(saved.has(dayKey), false)
  assert.equal(play(), false)
  setWelcomeMode('once')
  assert.equal(saved.has(modeKey), false)
})

test('延迟授权不会覆盖另一标签页更新的播放记录，损坏的偏好安全回退', () => {
  markWelcomePlayed(tonight)
  saved.set(dayKey, '2027-01-01')
  saveConsent({ preferences: true, account: false })
  saveAppearance()
  assert.equal(play({ now: tomorrow }), false)
  saved.set(modeKey, 'invalid')
  saved.set(dayKey, 'invalid')
  initTheme()
  assert.equal(welcomeMode.value, 'daily')
  assert.equal(play({ mode: 'once' }), true)
})

test('宽屏同一基线、窄屏上下分行，收笔都对齐真实标题中心', () => {
  const title = { x: 157, y: 241, width: 267 }
  for (const [width, height, stacked] of [[1440, 900, false], [844, 390, false], [768, 1024, true], [320, 568, true]]) {
    const { greeting, signature, mottoY, size } = compose(width, height, 2700, title)
    assert.equal(signature.y > greeting.y, stacked)
    assert.ok(greeting.x >= 0)
    assert.ok(signature.x + 1284 * signature.scale <= width)
    assert.ok(mottoY + size * 1.5 < height)
    const end = compose(width, height, 3600, title).signature
    assert.ok(Math.abs(end.x + 962 * end.scale - title.x) < 1e-6)
    assert.ok(Math.abs(end.y + 62 * end.scale - title.y) < 1e-6)
  }
})
