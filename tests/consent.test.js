import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import {
  consent, loadAccount, loadPreference, saveAccount, saveConsent, savePreference, settingsOpen, syncConsent
} from '../src/composables/useConsent.js'
import { initTheme, saveAppearance, useTheme } from '../src/composables/useTheme.js'

const saved = new Map()
const consentKey = 'tcmseek-consent-v1'
const reload = () => syncConsent({ key: consentKey })
const { setTheme, setVisualStyle, setDisplayMode, currentTheme, visualStyle, displayMode } = useTheme()

beforeEach(() => {
  saved.clear()
  globalThis.document = { documentElement: { dataset: {}, classList: { toggle() {} } } }
  globalThis.window = {}
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: key => saved.get(key) ?? null,
      setItem: (key, value) => saved.set(key, value),
      removeItem: key => saved.delete(key)
    }
  })
  reload()
  initTheme()
})

test('首次访问可临时切换外观，未授权前不写入偏好或账号', () => {
  assert.equal(consent.value, null)
  setTheme('iris')
  setVisualStyle('linear')
  setDisplayMode('light')
  savePreference('tcmseek-language', 'en')
  saveAccount('demo')
  assert.equal(currentTheme.value, 'iris')
  assert.equal(visualStyle.value, 'linear')
  assert.equal(displayMode.value, 'light')
  assert.equal(saved.size, 0)
})

test('历史外观不提前删除或覆盖，旧账号在授权前不自动填入', () => {
  saved.set('tcmseek-theme', 'lagoon')
  saved.set('rememberedAccount', 'demo')
  initTheme()
  assert.equal(currentTheme.value, 'lagoon')
  assert.equal(loadAccount(), null)
  setTheme('artemisia')
  assert.equal(saved.get('tcmseek-theme'), 'lagoon')
  saveConsent({ preferences: true, account: false })
  saveAppearance()
  assert.equal(saved.has('rememberedAccount'), false)
  assert.equal(saved.get('tcmseek-theme'), 'artemisia')
})

test('全部允许后保存当前语言、外观和勾选的账号，重新加载后恢复', () => {
  setTheme('lagoon')
  setDisplayMode('dark')
  setVisualStyle('glassmorphism')
  saveConsent({ preferences: true, account: true })
  assert.equal(loadAccount(), null)
  saveAppearance()
  savePreference('tcmseek-language', 'en')
  saveAccount('demo')
  reload()
  initTheme()
  assert.deepEqual(consent.value, { preferences: true, account: true })
  assert.equal(loadPreference('tcmseek-language'), 'en')
  assert.equal(loadAccount(), 'demo')
  assert.equal(currentTheme.value, 'lagoon')
  assert.equal(displayMode.value, 'dark')
  assert.equal(visualStyle.value, 'glassmorphism')
  saveAccount(null)
  assert.equal(saved.has('rememberedAccount'), false)
})

test('可单独授权任一类，撤回后不能再次写入', () => {
  saveConsent({ preferences: false, account: true })
  saveAccount('demo')
  savePreference('tcmseek-language', 'en')
  assert.equal(loadAccount(), 'demo')
  assert.equal(saved.has('tcmseek-language'), false)
  saveConsent({ preferences: true, account: false })
  saveAccount('other')
  savePreference('tcmseek-language', 'en')
  assert.equal(saved.has('rememberedAccount'), false)
  assert.equal(loadPreference('tcmseek-language'), 'en')
})

test('仅必要清理全部可选项，保留登录、工具状态和授权决定', () => {
  saved.set('loginUser', 'user')
  saved.set('wemolUserName', 'tool')
  saved.set('other', 'unrelated')
  saveConsent({ preferences: true, account: true })
  saveAppearance()
  savePreference('tcmseek-language', 'en')
  saveAccount('demo')
  settingsOpen.value = true
  saveConsent({ preferences: false, account: false })
  assert.equal(settingsOpen.value, false)
  setTheme('iris')
  assert.equal(currentTheme.value, 'iris')
  reload()
  initTheme()
  assert.equal(currentTheme.value, 'lagoon')
  assert.equal(visualStyle.value, 'glass')
  assert.deepEqual(consent.value, { preferences: false, account: false })
  assert.deepEqual(Object.fromEntries(saved), {
    loginUser: 'user', wemolUserName: 'tool', other: 'unrelated',
    [consentKey]: JSON.stringify({ preferences: false, account: false })
  })
})

test('其他标签页撤回、清空或存储记录损坏时，不继续写入可选数据', () => {
  saveConsent({ preferences: true, account: true })
  for (const record of ['{"preferences":false,"account":false}', '{', '{"preferences":"true"}', null]) {
    if (record === null) saved.clear()
    else saved.set(consentKey, record)
    syncConsent({ key: record === null ? null : consentKey })
    savePreference('tcmseek-language', 'en')
    saveAccount('demo')
    assert.equal(saved.has('rememberedAccount'), false)
    assert.equal(saved.has('tcmseek-language'), false)
  }
  assert.equal(consent.value, null)
})

test('禁用存储时仅在当前页面保留选择', () => {
  Object.defineProperty(globalThis, 'localStorage', { get() { throw new Error('blocked') } })
  reload()
  saveConsent({ preferences: true, account: false })
  setVisualStyle('dashboard')
  assert.equal(visualStyle.value, 'dashboard')
  assert.equal(consent.value.preferences, true)
  assert.equal(saved.size, 0)
})
