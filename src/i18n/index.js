import { createI18n } from 'vue-i18n'
import zh from './locales/zh'
import en from './locales/en'
import { loadPreference, savePreference } from '../composables/useConsent.js'

const savedLanguage = loadPreference('tcmseek-language')
const defaultLocale = ['en', 'en-cn'].includes(savedLanguage) ? 'en' : 'zh'

const i18n = createI18n({
  legacy: false, // 使用 Composition API 模式
  locale: defaultLocale,
  fallbackLocale: 'zh',
  messages: {
    zh,
    en
  }
})

document.documentElement.lang = defaultLocale === 'zh' ? 'zh-CN' : 'en'

export function setLanguage(lang) {
  if (lang !== 'zh' && lang !== 'en') return
  i18n.global.locale.value = lang
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
  savePreference('tcmseek-language', lang)
}

export default i18n
