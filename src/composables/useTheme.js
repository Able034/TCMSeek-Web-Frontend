import { computed, readonly, ref } from 'vue'
import { loadPreference, savePreference } from './useConsent.js'
import { saveWelcomeDay } from '../welcome/playback.js'

const themeKey = 'tcmseek-theme'
const modeKey = 'tcmseek-display-mode'
const linearModeKey = 'tcmseek-linear-mode'
const styleKey = 'tcmseek-visual-style'
const welcomeKey = 'tcmseek-welcome-mode'
const palettes = {
  classic: ['herbal', 'porcelain', 'perilla', 'agarwood', 'cinnabar', 'ink'],
  gradients: ['lagoon', 'iris', 'wisteria', 'artemisia', 'ocean', 'paper']
}
const themes = Object.values(palettes).flat()
const displayModes = ['light', 'dark', 'system']
const visualStyles = ['default', 'glass', 'cel', 'linear', 'dashboard', 'glassmorphism']
const welcomeModes = ['always', 'daily', 'once', 'off']
const defaultWelcome = 'daily'
const welcomeMode = ref(defaultWelcome)
const defaultTheme = 'lagoon'
const defaultMode = 'system'
const defaultStyle = 'glass'
const currentTheme = ref(defaultTheme)
const visualStyle = ref(defaultStyle)
// Linear 首次使用深色，单独记忆明暗，不覆盖其他风格的显示模式。
const baseMode = ref(defaultMode)
const linearMode = ref('dark')
const displayMode = computed(() => visualStyle.value === 'linear' ? linearMode.value : baseMode.value)
const isDark = ref(false)
let darkQuery

function readOption(key, options, fallback) {
  const saved = loadPreference(key)
  return options.includes(saved) ? saved : fallback
}

// 用户可能在授权之前已经调整过外观。
export function saveAppearance() {
  savePreference(themeKey, currentTheme.value)
  savePreference(modeKey, baseMode.value)
  savePreference(linearModeKey, linearMode.value)
  savePreference(styleKey, visualStyle.value)
  savePreference(welcomeKey, welcomeMode.value)
  saveWelcomeDay()
}

function setWelcomeMode(mode) {
  if (!welcomeModes.includes(mode) || mode === welcomeMode.value) return
  welcomeMode.value = mode
  savePreference(welcomeKey, mode)
}

function applyMode() {
  isDark.value = displayMode.value === 'dark' || (displayMode.value === 'system' && !!darkQuery?.matches)
  document.documentElement.classList.toggle('dark', isDark.value)
}

// 在 Vue 挂载之前恢复偏好。系统变化只影响实际显示，不覆盖用户选择。
export function initTheme() {
  currentTheme.value = readOption(themeKey, themes, defaultTheme)
  baseMode.value = readOption(modeKey, displayModes, defaultMode)
  linearMode.value = readOption(linearModeKey, displayModes, 'dark')
  visualStyle.value = readOption(styleKey, visualStyles, defaultStyle)
  welcomeMode.value = readOption(welcomeKey, welcomeModes, defaultWelcome)
  document.documentElement.dataset.theme = currentTheme.value
  document.documentElement.dataset.visualStyle = visualStyle.value
  darkQuery ??= window.matchMedia?.('(prefers-color-scheme: dark)')
  darkQuery?.addEventListener?.('change', applyMode)
  applyMode()
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => darkQuery?.removeEventListener?.('change', applyMode))
}

function changeAppearance({ theme, mode, style, reset = false }) {
  const update = () => {
    if (themes.includes(theme) && theme !== currentTheme.value) {
      currentTheme.value = theme
      document.documentElement.dataset.theme = theme
      savePreference(themeKey, theme)
    }
    if (visualStyles.includes(style) && style !== visualStyle.value) {
      visualStyle.value = style
      document.documentElement.dataset.visualStyle = style
      savePreference(styleKey, style)
    }
    if (reset) setWelcomeMode(defaultWelcome)
    if (reset && linearMode.value !== 'dark') {
      linearMode.value = 'dark'
      savePreference(linearModeKey, 'dark')
    }
    if (displayModes.includes(mode) && mode !== displayMode.value) {
      const linear = visualStyle.value === 'linear'
      const activeMode = linear ? linearMode : baseMode
      activeMode.value = mode
      savePreference(linear ? linearModeKey : modeKey, mode)
    }
    applyMode()
  }

  if (document.startViewTransition && window.matchMedia?.('(prefers-reduced-motion: no-preference)').matches) {
    document.startViewTransition(update)
  } else {
    update()
  }
}

export function useTheme() {
  return {
    palettes,
    displayModes,
    visualStyles,
    welcomeModes,
    welcomeMode: readonly(welcomeMode),
    setWelcomeMode,
    currentTheme: readonly(currentTheme),
    displayMode: readonly(displayMode),
    visualStyle: readonly(visualStyle),
    isDark: readonly(isDark),
    setTheme: theme => changeAppearance({ theme }),
    setDisplayMode: mode => changeAppearance({ mode }),
    setVisualStyle: style => changeAppearance({ style }),
    resetAppearance: () => changeAppearance({ theme: defaultTheme, mode: defaultMode, style: defaultStyle, reset: true })
  }
}
