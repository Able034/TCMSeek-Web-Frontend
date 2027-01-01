import { computed, readonly, ref } from 'vue'

const themeKey = 'tcmseek-theme'
const modeKey = 'tcmseek-display-mode'
const linearModeKey = 'tcmseek-linear-mode'
const styleKey = 'tcmseek-visual-style'
const palettes = {
  classic: ['herbal', 'porcelain', 'perilla', 'agarwood', 'cinnabar', 'ink'],
  gradients: ['lagoon', 'iris', 'wisteria', 'peach', 'sunrise', 'dusk']
}
const themes = Object.values(palettes).flat()
const displayModes = ['light', 'dark', 'system']
const visualStyles = ['default', 'glass', 'cel', 'linear', 'dashboard', 'glassmorphism']
const defaultTheme = 'herbal'
const defaultMode = 'system'
const defaultStyle = 'default'
const currentTheme = ref(defaultTheme)
const visualStyle = ref(defaultStyle)
// Linear 首次使用深色，单独记忆明暗，不覆盖其他风格的显示模式。
const baseMode = ref(defaultMode)
const linearMode = ref('dark')
const displayMode = computed(() => visualStyle.value === 'linear' ? linearMode.value : baseMode.value)
const isDark = ref(false)
let darkQuery

function loadPreference(key, options, fallback) {
  try {
    const saved = localStorage.getItem(key)
    if (options.includes(saved)) return saved
  } catch {
    // 浏览器禁用存储时使用默认值，仍允许在当前页面切换。
  }
  return fallback
}

function savePreference(key, value) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // 存储不可用时保留本次选择。
  }
}

function applyMode() {
  isDark.value = displayMode.value === 'dark' || (displayMode.value === 'system' && !!darkQuery?.matches)
  document.documentElement.classList.toggle('dark', isDark.value)
}

// 在 Vue 挂载之前恢复偏好。系统变化只影响实际显示，不覆盖用户选择。
export function initTheme() {
  currentTheme.value = loadPreference(themeKey, themes, defaultTheme)
  baseMode.value = loadPreference(modeKey, displayModes, defaultMode)
  linearMode.value = loadPreference(linearModeKey, displayModes, 'dark')
  visualStyle.value = loadPreference(styleKey, visualStyles, defaultStyle)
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
