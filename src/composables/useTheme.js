import { readonly, ref } from 'vue'

const storageKey = 'tcmseek-theme'
const themes = ['herbal', 'porcelain', 'perilla', 'agarwood', 'cinnabar', 'ink']
const defaultTheme = 'herbal'
const currentTheme = ref(defaultTheme)

function applyTheme(id) {
  currentTheme.value = themes.includes(id) ? id : defaultTheme
  document.documentElement.dataset.theme = currentTheme.value
}

// 在 Vue 挂载之前恢复，首次渲染不播放切换动画。
export function initTheme() {
  let saved
  try {
    saved = localStorage.getItem(storageKey)
  } catch {
    // 浏览器禁用存储时仍允许在当前页面换肤。
  }
  applyTheme(saved)
}

function setTheme(id) {
  if (!themes.includes(id) || id === currentTheme.value) return

  const update = () => {
    applyTheme(id)
    try {
      localStorage.setItem(storageKey, id)
    } catch {
      // 存储不可用时保留本次选择。
    }
  }

  if (document.startViewTransition && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
    document.startViewTransition(update)
  } else {
    update()
  }
}

export function useTheme() {
  return { themes, defaultTheme, currentTheme: readonly(currentTheme), setTheme }
}
