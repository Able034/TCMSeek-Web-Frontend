import { readonly, ref, shallowRef } from 'vue'

const consentKey = 'tcmseek-consent-v1'
const accountKey = 'rememberedAccount'
const preferenceKeys = [
  'tcmseek-language', 'tcmseek-theme', 'tcmseek-display-mode',
  'tcmseek-linear-mode', 'tcmseek-visual-style',
  'tcmseek-welcome-mode', 'tcmseek-welcome-day'
]

function read(key) {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function write(key, value) {
  try {
    if (value == null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    // 禁用存储或空间不足时，本页仍可使用。
  }
}

function readConsent() {
  try {
    const value = JSON.parse(read(consentKey))
    if (typeof value?.preferences === 'boolean' && typeof value.account === 'boolean') {
      return { preferences: value.preferences, account: value.account }
    }
  } catch {
    // 无效记录不视为同意。
  }
  return null
}

const decision = shallowRef(typeof window === 'undefined' ? null : readConsent())
export const consent = readonly(decision)
export const settingsOpen = ref(false)

export function syncConsent(event) {
  if (event.key === consentKey || event.key === null) {
    decision.value = readConsent()
    settingsOpen.value = false
  }
}

export function saveConsent({ preferences, account }) {
  const next = { preferences: preferences === true, account: account === true }
  // 仅删除撤回授权的可选项，不影响登录、研究任务和其他站点数据。
  if (!next.preferences) preferenceKeys.forEach(key => write(key, null))
  if (!next.account) write(accountKey, null)
  write(consentKey, JSON.stringify(next))
  decision.value = next
  settingsOpen.value = false
}

export function loadPreference(key) {
  // 升级前已主动保存的显示设置继续生效，首次确认前不新增或覆盖。
  if (!preferenceKeys.includes(key) || decision.value?.preferences === false) return null
  return read(key)
}

export function savePreference(key, value) {
  if (preferenceKeys.includes(key) && decision.value?.preferences) write(key, value)
}

export function loadAccount() {
  return decision.value?.account ? read(accountKey) : null
}

export function saveAccount(account) {
  if (decision.value?.account) write(accountKey, account)
}
