import { consent, loadPreference, savePreference } from '../composables/useConsent.js'

const dayKey = 'tcmseek-welcome-day'
let pendingDay

// 按用户所在地的日历翻篇，而非 UTC 零点或上次播放后 24 小时。
function localDay(date) {
  const pad = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function savedDay() {
  const last = loadPreference(dayKey)
  return /^\d{4}-\d{2}-\d{2}$/.test(last) ? last : null
}

export function shouldPlayWelcome({ mode, navigationType, reducedMotion, now = new Date() }) {
  if (reducedMotion || navigationType === 'reload' || navigationType === 'back_forward') return false
  // 明确拒绝外观存储后，不在每次打开时重复打扰。
  if (consent.value?.preferences === false || mode === 'off') return false
  if (mode === 'always') return true
  const last = pendingDay ?? savedDay()
  return mode === 'once' ? !last : last !== localDay(now)
}

// 播放即记一次，手动跳过也算。初次询问存储授权时只留在本页内存。
export function markWelcomePlayed(now = new Date()) {
  const day = localDay(now)
  if (!consent.value) pendingDay = day
  else savePreference(dayKey, day)
}

export function saveWelcomeDay() {
  if (!pendingDay || !consent.value?.preferences) return
  // 另一标签页可能已在次日播放，迟来的授权不应覆盖更新的日期。
  const last = savedDay()
  if (!last || last < pendingDay) savePreference(dayKey, pendingDay)
  pendingDay = undefined
}
