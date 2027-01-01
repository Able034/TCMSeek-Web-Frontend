<template>
  <div
    v-click-outside="close"
    class="theme-selector"
    @keydown.esc="dismiss"
    @focusout="onFocusOut"
  >
    <button
      ref="trigger"
      type="button"
      class="theme-trigger"
      :aria-label="t('theme.toggle', { color: t(`theme.${currentTheme}`) })"
      :title="t('theme.title')"
      :aria-expanded="open"
      aria-controls="theme-panel"
      @click="toggle"
    >
      <svg width="23" height="23" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path fill="none" stroke="currentColor" stroke-width="1.8" d="M12 2.5a9.5 9.5 0 1 0 0 19c2 0 2.8-1.4 2-3.1l-.4-.9a2 2 0 0 1 1.9-2.9h1.8c2.8 0 4.2-1.6 4.2-4C21.5 6 17.2 2.5 12 2.5Z" />
        <circle cx="6.7" cy="12.7" r="1.35" />
        <circle cx="9.1" cy="8.1" r="1.35" />
        <circle cx="14.1" cy="7" r="1.35" />
        <circle cx="17.6" cy="10.4" r="1.35" />
      </svg>
    </button>

    <section v-show="open" id="theme-panel" class="theme-panel" aria-labelledby="theme-title">
      <header>
        <h2 id="theme-title">{{ t('theme.title') }}</h2>
        <button class="close" type="button" :aria-label="t('theme.close')" @click="dismiss">
          <el-icon><Close /></el-icon>
        </button>
      </header>
      <div class="palette" role="radiogroup" aria-labelledby="theme-title">
        <label v-for="id in themes" :key="id" class="option">
          <input type="radio" name="theme" :value="id" :checked="id === currentTheme" @change="setTheme(id)">
          <span class="swatch" :data-theme="id" aria-hidden="true">
            <el-icon v-if="id === currentTheme"><Check /></el-icon>
          </span>
          <span class="name">{{ t(`theme.${id}`) }}</span>
        </label>
      </div>
      <button type="button" class="reset" @click="setTheme(defaultTheme)">
        <el-icon><RefreshLeft /></el-icon>{{ t('theme.reset') }}
      </button>
    </section>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ClickOutside as vClickOutside } from 'element-plus'
import { Check, Close, RefreshLeft } from '@element-plus/icons-vue'
import { useTheme } from '@/composables/useTheme'

const emit = defineEmits(['open'])
const { t } = useI18n()
const { themes, currentTheme, defaultTheme, setTheme } = useTheme()
const open = ref(false)
const trigger = ref(null)

function toggle() {
  open.value = !open.value
  if (open.value) emit('open')
}

function close() {
  open.value = false
}

function dismiss() {
  close()
  trigger.value.focus({ preventScroll: true })
}

function onFocusOut(event) {
  if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close()
}
</script>

<style scoped>
.theme-selector {
  position: relative;
  flex: none;
}

button {
  display: flex;
  align-items: center;
  justify-content: center;
  font: inherit;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: var(--theme-muted);
  cursor: pointer;
}

.theme-trigger {
  width: 44px;
  height: 44px;
  color: var(--theme-dark);
}

button:hover, .theme-trigger[aria-expanded="true"] {
  background: var(--theme-bg);
  color: var(--theme-dark);
}

button:focus-visible, input:focus-visible ~ .name {
  outline: 2px solid var(--theme-primary);
  outline-offset: 3px;
}

.theme-panel {
  position: absolute;
  top: calc(100% + 12px);
  right: 0;
  width: min(348px, calc(100vw - 32px));
  max-height: calc(100vh - 92px);
  max-height: calc(100dvh - 92px);
  overflow-y: auto;
  padding: 12px 16px 8px;
  border-radius: 16px;
  border: 1px solid var(--theme-line);
  background: white;
  box-shadow: 0 12px 36px rgba(20, 32, 45, .14), 0 2px 6px rgba(20, 32, 45, .05);
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

h2 { font-size: 16px; }
.close { width: 32px; height: 32px; }

.palette {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px 4px;
  padding: 16px 0 18px;
  border-bottom: 1px solid var(--theme-line);
}

.option {
  position: relative;
  display: flex;
  align-items: center;
  flex-direction: column;
  gap: 10px;
  color: var(--theme-text);
  text-align: center;
  font-size: 13px;
  line-height: 1.35;
  cursor: pointer;
}

.option:lang(en) { font-size: 12px; }

@media (max-width: 360px) {
  .palette { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

/* 保留原生单选框的方向键操作和读屏语义。 */
input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}

.swatch {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  font-size: 21px;
  color: white;
  background: var(--theme-gradient);
  border-radius: 50%;
  box-shadow: 0 3px 7px rgba(var(--theme-rgb), .17);
  transition: box-shadow 160ms ease;
}

.option:hover .swatch {
  box-shadow: 0 0 0 5px var(--theme-soft);
}

input:checked + .swatch {
  box-shadow: 0 0 0 3px white, 0 0 0 5px var(--theme-primary);
}

input:checked ~ .name {
  font-weight: 600;
  color: var(--theme-dark);
}

.reset {
  margin-top: 8px;
  width: 100%;
  gap: 6px;
  min-height: 36px;
  font-size: 13px;
  color: var(--theme-dark);
}
</style>
