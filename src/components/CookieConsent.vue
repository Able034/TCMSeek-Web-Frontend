<template>
  <dialog ref="dialog" class="consent" aria-labelledby="consent-title"
    @cancel.prevent="settingsOpen = false" @keydown.esc.prevent="settingsOpen = false">
    <div class="consent-inner">
      <div class="consent-body">
        <div class="consent-header">
          <h2 id="consent-title" ref="title" tabindex="-1" autofocus>{{ t('consent.title') }}</h2>
          <button class="language" type="button" :lang="otherLocale" @click="setLanguage(otherLocale)">
            {{ otherLocale === 'en' ? 'English' : '中文' }}
          </button>
          <button v-if="settingsOpen" type="button" class="close" :aria-label="t('consent.close')" @click="settingsOpen = false">
            <el-icon><Close /></el-icon>
          </button>
        </div>
        <p v-if="!settingsOpen">
          {{ t('consent.description') }}
          <button class="manage" type="button" @click="settingsOpen = true">{{ t('consent.manage') }}</button>
        </p>
        <p v-else>{{ t('consent.explanation') }}</p>
        <div v-if="settingsOpen" class="choices">
          <label>
            {{ t('consent.necessary') }}
            <input role="switch" type="checkbox" disabled checked />
          </label>
          <label>
            {{ t('consent.preferences') }}
            <input v-model="preferences" role="switch" type="checkbox" />
          </label>
          <label>
            {{ t('consent.account') }}
            <input v-model="account" role="switch" type="checkbox" />
          </label>
        </div>
      </div>
      <div class="actions">
        <button v-if="settingsOpen" type="button" class="primary" @click="confirm(preferences, account)">
          {{ t('consent.save') }}
        </button>
        <button v-else type="button" class="primary" @click="confirm(true, true)">{{ t('consent.all') }}</button>
        <button type="button" @click="confirm(false, false)">{{ t('consent.essential') }}</button>
      </div>
    </div>
  </dialog>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, watchPostEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { Close } from '@element-plus/icons-vue'
import { consent, saveConsent, settingsOpen, syncConsent } from '@/composables/useConsent'
import { saveAppearance } from '@/composables/useTheme'
import { setLanguage } from '@/i18n'

const props = defineProps({ suspended: Boolean })
const { t, locale } = useI18n()
const otherLocale = computed(() => locale.value === 'en' ? 'zh' : 'en')
const dialog = ref(null)
const title = ref(null)
const preferences = ref(true)
const account = ref(true)

onMounted(() => window.addEventListener('storage', syncConsent))
onBeforeUnmount(() => window.removeEventListener('storage', syncConsent))

// 欢迎动画结束后再进入浏览器模态层，阻止点击和键盘焦点穿透到页面。
watchPostEffect(() => {
  const modal = dialog.value
  if (!modal) return
  if (props.suspended || (consent.value && !settingsOpen.value)) {
    modal.close()
  } else if (!modal.open) {
    modal.showModal()
  }
})

watch(settingsOpen, async open => {
  if (open) {
    preferences.value = consent.value?.preferences ?? true
    account.value = consent.value?.account ?? true
  }
  await nextTick()
  if (dialog.value?.open) title.value.focus()
})

function confirm(allowPreferences, allowAccount) {
  saveConsent({ preferences: allowPreferences, account: allowAccount })
  if (allowPreferences) {
    setLanguage(locale.value)
    saveAppearance()
  }
}
</script>

<style scoped>
:global(html:has(dialog.consent[open])) {
  overflow: hidden;
  scrollbar-gutter: stable;
}
.consent::backdrop { background: rgb(9 23 36 / 32%); }
.consent {
  position: fixed;
  inset: auto 0 0;
  margin: 0;
  width: 100%;
  max-width: none;
  border: 0;
  max-height: 85dvh;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 20px 5vw calc(20px + env(safe-area-inset-bottom));
  background: var(--glass-overlay, var(--el-bg-color-overlay));
  -webkit-backdrop-filter: var(--glass-blur, none);
  backdrop-filter: var(--glass-blur, none);
  border-top: 1px solid var(--panel-edge, var(--theme-line));
  box-shadow: 0 -8px 36px rgb(12 24 44 / 10%);
  color: var(--theme-ink);
  font-size: 14px;
}
.consent-inner {
  max-width: 1160px;
  margin: auto;
  display: grid;
  align-items: center;
  grid-template-columns: 1fr auto;
  gap: 3vw;
}
.consent-header, .choices, label, button {
  display: flex;
  align-items: center;
  gap: 8px;
}
h2 { font-size: 18px; font-weight: 650; line-height: 1.35; outline: none; }
p { margin: 6px 0 0; line-height: 1.65; color: var(--theme-text); }
.close { margin-left: auto; width: 30px; }
.manage { display: inline; min-height: 0; margin-left: 6px; text-decoration: underline; text-underline-offset: 3px; }
button {
  justify-content: center;
  background: none;
  border: 0;
  font: inherit;
  font-weight: 550;
  color: var(--theme-primary);
  cursor: pointer;
  min-height: 30px;
  gap: 5px;
}
button:hover { text-decoration: underline; text-underline-offset: 3px; }
.language { margin-left: 10px; font-size: 13px; }
.choices { margin-top: 14px; flex-wrap: wrap; gap: 8px clamp(18px, 3vw, 44px); }
label { font-weight: 500; cursor: pointer; min-height: 32px; }
label:first-child { cursor: default; }
input {
  appearance: none;
  border: 0;
  background: var(--theme-muted);
  border-radius: 20px;
  width: 37px;
  height: 22px;
  padding: 3px;
  flex: none;
  cursor: inherit;
}
input::after {
  content: '';
  display: block;
  width: 16px;
  height: 16px;
  background: white;
  border-radius: 50%;
}
input:checked { background: var(--theme-solid); }
input:checked::after { transform: translateX(15px); }
input:disabled { opacity: .65; }
.actions { display: grid; grid-template-columns: repeat(2, minmax(124px, 1fr)); gap: 10px; }
.actions button {
  min-height: 40px;
  padding: 8px 16px;
  border-radius: min(10px, var(--panel-radius, 8px));
  border: 1px solid var(--theme-border);
  color: var(--theme-ink);
  background: var(--el-bg-color);
}
.actions .primary { background: var(--theme-gradient); color: white; border: 0; }
.actions button:hover { border-color: var(--theme-primary); text-decoration: none; filter: brightness(.95); }
@media (max-width: 900px) {
  .consent { padding: 18px 4vw calc(18px + env(safe-area-inset-bottom)); }
  .consent-inner { grid-template-columns: 1fr; gap: 14px; }
  .actions { grid-template-columns: repeat(2, 1fr); }
  .language { margin-left: auto; }
  .close { margin-left: 0; }
}
@media (max-width: 680px) {
  .consent { font-size: 13px; }
  h2 { font-size: 16px; }
  .choices { display: grid; gap: 4px; margin-top: 10px; }
  .choices label { justify-content: space-between; }
  .actions button { padding: 6px 4px; line-height: 1.3; }
}
</style>
