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
      :aria-label="t('theme.toggle', {
        color: t(`theme.${currentTheme}`),
        mode: t(`theme.${displayMode}`),
        style: t(`theme.${visualStyle}`)
      })"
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
      <h3 id="mode-title">{{ t('theme.mode') }}</h3>
      <div class="modes" role="radiogroup" aria-labelledby="mode-title">
        <label v-for="mode in displayModes" :key="mode">
          <input type="radio" name="display-mode" :value="mode" :checked="mode === displayMode" @change="setDisplayMode(mode)">
          <span class="mode">
            <el-icon aria-hidden="true"><component :is="modeIcons[mode]" /></el-icon>
            {{ t(`theme.${mode}`) }}
          </span>
        </label>
      </div>
      <h3 id="welcome-title">{{ t('theme.welcome.title') }}</h3>
      <div class="modes welcome-modes" role="radiogroup" aria-labelledby="welcome-title">
        <label v-for="mode in welcomeModes" :key="mode">
          <input type="radio" name="welcome-mode" :value="mode" :checked="mode === welcomeMode" @change="setWelcomeMode(mode)">
          <span class="mode">{{ t(`theme.welcome.${mode}`) }}</span>
        </label>
      </div>
      <p v-if="!consent?.preferences" class="welcome-note">
        {{ t(consent ? 'theme.welcome.disabled' : 'theme.welcome.storage') }}
      </p>
      <h3 id="style-title">{{ t('theme.style') }}</h3>
      <div class="styles" role="radiogroup" aria-labelledby="style-title">
        <label v-for="style in visualStyles" :key="style">
          <input type="radio" name="visual-style" :value="style" :checked="style === visualStyle" @change="setVisualStyle(style)">
          <span class="style-option">
            <span class="preview" :class="style" aria-hidden="true"></span>
            {{ t(`theme.${style}`) }}
            <el-icon v-if="style === visualStyle" aria-hidden="true"><Check /></el-icon>
          </span>
        </label>
      </div>
      <div class="palettes" role="radiogroup" :aria-label="t('theme.palette')">
        <div v-for="(colors, group) in palettes" :key="group" :class="group">
          <h3>{{ t(`theme.${group}`) }}</h3>
          <div class="palette">
            <label v-for="id in colors" :key="id" class="option">
              <input type="radio" name="theme" :value="id" :checked="id === currentTheme" @change="setTheme(id)">
              <span class="swatch" :data-theme="id" aria-hidden="true">
                <el-icon v-if="id === currentTheme"><Check /></el-icon>
              </span>
              <span class="name">{{ t(`theme.${id}`) }}</span>
            </label>
          </div>
        </div>
      </div>
      <button type="button" class="reset" @click="resetAppearance">
        <el-icon><RefreshLeft /></el-icon>{{ t('theme.reset') }}
      </button>
    </section>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ClickOutside as vClickOutside } from 'element-plus'
import { Check, Close, Monitor, Moon, RefreshLeft, Sunny } from '@element-plus/icons-vue'
import { consent } from '@/composables/useConsent'
import { useTheme } from '@/composables/useTheme'

const emit = defineEmits(['open'])
const { t } = useI18n()
const modeIcons = { light: Sunny, dark: Moon, system: Monitor }
const {
  palettes, displayModes, visualStyles, currentTheme, displayMode, visualStyle,
  welcomeModes, welcomeMode, setWelcomeMode,
  setTheme, setDisplayMode, setVisualStyle, resetAppearance
} = useTheme()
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

button:focus-visible, input:focus-visible + span {
  outline: 2px solid var(--theme-primary);
  outline-offset: 5px;
}

.theme-panel {
  position: absolute;
  top: calc(100% + 26px);
  right: 0;
  width: min(388px, calc(100vw - 32px));
  max-height: calc(100vh - 104px);
  max-height: calc(100dvh - 104px);
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 14px 18px 10px;
  border-radius: 16px;
  border: 1px solid var(--theme-line);
  background: var(--el-bg-color-overlay);
  box-shadow: 0 12px 36px rgba(10, 18, 30, .18), 0 2px 6px rgba(10, 18, 30, .06);
}

header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

h2 { font-size: 17px; color: var(--theme-ink); }
h3 { font-size: 13px; color: var(--theme-text); margin: 12px 0 8px; }
.close { width: 32px; height: 32px; }

.modes, .styles, .palette {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.modes {
  gap: 3px;
  padding: 4px;
  border-radius: 11px;
  background: var(--el-fill-color-light);
}

label {
  position: relative;
  color: var(--theme-text);
  text-align: center;
  font-size: 13px;
  line-height: 1.35;
  cursor: pointer;
}

/* 保留原生单选框的方向键操作和读屏语义。 */
input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
}

.mode {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 6px;
  min-height: 36px;
  border-radius: 8px;
}

.welcome-note { margin-top: 6px; font-size: 12px; line-height: 1.5; color: var(--theme-muted); }
.welcome-modes { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.welcome-modes:lang(en) { grid-template-columns: repeat(2, minmax(0, 1fr)); }

@media (max-width: 355px) {
  .welcome-modes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.mode .el-icon { font-size: 16px; }
label:hover .mode { color: var(--theme-dark); }
input:checked + .mode {
  background: var(--el-bg-color-overlay);
  box-shadow: inset 0 0 0 1px var(--theme-border), 0 1px 5px rgba(10, 18, 30, .12);
}

.styles { gap: 8px; }
.style-option { overflow-wrap: anywhere; }

.style-option {
  display: grid;
  place-items: center;
  gap: 3px;
  height: 100%;
  padding: 6px 2px;
  border-radius: 10px;
  background: var(--theme-bg);
  box-shadow: inset 0 0 0 1px var(--theme-line);
}

.style-option .el-icon {
  position: absolute;
  top: 5px;
  right: 5px;
  border-radius: 50%;
  padding: 2px;
  width: 15px;
  height: 15px;
  color: white;
  background: var(--theme-solid);
}

label:hover .style-option { box-shadow: inset 0 0 0 1px var(--theme-primary); }
input:checked + .style-option {
  color: var(--theme-dark);
  font-weight: 600;
  box-shadow: inset 0 0 0 2px var(--theme-primary);
}

/* 用相同的圆形和小卡片展示各风格在当前配色下的差异。 */
.preview {
  position: relative;
  width: 52px;
  height: 36px;
}

.preview::before, .preview::after {
  content: '';
  position: absolute;
  box-sizing: border-box;
}

.preview::before {
  top: 1px;
  right: 1px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: linear-gradient(135deg, var(--theme-solid), var(--palette-deep));
}

.preview::after {
  bottom: 2px;
  left: 2px;
  width: 38px;
  height: 24px;
  border-radius: 5px;
  color: var(--theme-primary);
  background:
    linear-gradient(currentColor, currentColor) 6px 7px / 13px 3px no-repeat,
    linear-gradient(var(--theme-border), var(--theme-border)) 6px 14px / 24px 3px no-repeat,
    var(--el-bg-color-overlay);
  box-shadow: 0 2px 5px rgb(0 0 0 / 18%);
}

.glass::after {
  background-color: color-mix(in srgb, var(--el-bg-color-overlay) 40%, transparent);
  -webkit-backdrop-filter: blur(3px);
  backdrop-filter: blur(3px);
  box-shadow: inset 0 0 0 1px rgb(255 255 255 / 75%), 0 2px 5px var(--theme-shadow);
}

.cel::before { background: var(--theme-solid); }
.cel::before, .cel::after {
  box-shadow: 0 0 0 1.5px var(--theme-ink), 2px 2px 0 1.5px var(--theme-ink);
}

.linear::before {
  background: radial-gradient(at 30% 30%, #b6b9ff, #6869d6 42%, #202032 80%);
}
.linear::after {
  color: #dfdffc;
  background-color: #1b1b20;
  border: 1px solid #494950;
  box-shadow: 0 3px 6px #0003;
}
.dashboard::before {
  width: 36px;
  border-radius: 3px;
  background: linear-gradient(to right, #3fc5a8 45%, #202932 45% 50%, #ffd778 50%) center 5px / 26px 4px no-repeat #202932;
}
.dashboard::after {
  border-radius: 3px;
  background:
    linear-gradient(#69b9ff 0 0) 6px 11px / 4px 7px no-repeat,
    linear-gradient(#5bc79e 0 0) 13px 5px / 4px 13px no-repeat,
    linear-gradient(#f4b062 0 0) 20px 9px / 4px 9px no-repeat,
    linear-gradient(#a79aff 0 0) 27px 7px / 4px 11px no-repeat #2c3641;
  box-shadow: 0 0 0 1px #87919e;
}
.glassmorphism::before {
  background: linear-gradient(130deg, #ffb5d9, #7956ed 70%);
  box-shadow: -21px 6px 0 -3px #34c5e9;
}
.glassmorphism::after {
  color: white;
  background: linear-gradient(145deg, #ffffffb8, #f4eaff22);
  border: 1px solid #fffc;
  backdrop-filter: blur(4px);
  box-shadow: 0 5px 8px #563f922b;
}

.palettes {
  padding-bottom: 14px;
  border-bottom: 1px solid var(--theme-line);
}

.palette {
  gap: 12px 6px;
  padding-top: 3px;
}

.option {
  display: flex;
  align-items: center;
  flex-direction: column;
  gap: 7px;
}

.option:lang(en), .style-option:lang(en) { font-size: 12px; }

.swatch {
  display: grid;
  place-items: center;
  width: 32px;
  height: 32px;
  font-size: 18px;
  color: white;
  background: var(--theme-gradient);
  border-radius: 50%;
  box-shadow: 0 2px 5px rgba(var(--theme-rgb), .15);
  transition: box-shadow 160ms ease;
}

.gradients .swatch {
  width: 82%;
  border-radius: 9px;
  background: var(--theme-hero);
  color: var(--hero-text);
}

.option:hover input:not(:checked) + .swatch {
  box-shadow: 0 0 0 4px var(--el-fill-color);
}

input:checked + .swatch {
  box-shadow: 0 0 0 2px var(--el-bg-color-overlay), 0 0 0 4px var(--theme-primary);
}

input:checked + .mode, input:checked ~ .name {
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

@media (max-height: 755px) {
  h3 { margin: 8px 0 6px; }
  .palette { row-gap: 8px; }
  .option { gap: 4px; }
  .palettes { padding-bottom: 8px; }
}

@media (max-width: 410px) {
  .theme-panel { right: -4px; }
}

@media (max-width: 380px) {
  .theme-panel { padding-inline: 12px; }
  .mode { font-size: 12px; gap: 3px; }
  .option:lang(en), .style-option:lang(en) { font-size: 11px; }
  .styles { gap: 5px; }
  .preview { transform: scale(.88); }
}
</style>
