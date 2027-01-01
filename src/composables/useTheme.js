import { readonly, ref } from 'vue'

const themeKey = 'tcmseek-theme'
const modeKey = 'tcmseek-display-mode'
const styleKey = 'tcmseek-visual-style'
const palettes = {
  classic: ['herbal', 'porcelain', 'perilla', 'agarwood', 'cinnabar', 'ink'],
  gradients: ['lagoon', 'iris', 'wisteria', 'peach', 'sunrise', 'dusk']
}
const themes = Object.values(palettes).flat()
const displayModes = ['light', 'dark', 'system']
const visualStyles = ['default', 'glass', 'cel']
const defaultTheme = 'herbal'
const defaultMode = 'system'
const defaultStyle = 'default'
const currentTheme = ref(defaultTheme)
const displayMode = ref(defaultMode)
const visualStyle = ref(defaultStyle)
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
  displayMode.value = loadPreference(modeKey, displayModes, defaultMode)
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

function changeAppearance({ theme, mode, style }) {
  const update = () => {
    if (themes.includes(theme) && theme !== currentTheme.value) {
      currentTheme.value = theme
      document.documentElement.dataset.theme = theme
      savePreference(themeKey, theme)
    }
    if (displayModes.includes(mode) && mode !== displayMode.value) {
      displayMode.value = mode
      applyMode()
      savePreference(modeKey, mode)
    }
    if (visualStyles.includes(style) && style !== visualStyle.value) {
      visualStyle.value = style
      document.documentElement.dataset.visualStyle = style
      savePreference(styleKey, style)
    }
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
    resetAppearance: () => changeAppearance({ theme: defaultTheme, mode: defaultMode, style: defaultStyle })
  }
}
