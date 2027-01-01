<template>
  <section class="run-status" :class="[state, { busy: active || streaming }]" aria-live="off">
    <span class="run-indicator" aria-hidden="true"><i></i><i></i><i></i></span>
    <strong>{{ headline }}</strong>
    <span v-if="caption" class="run-elapsed">{{ caption }}</span>
    <button v-if="cancelable && active" type="button" class="run-cancel" @click="$emit('cancel')">停止</button>
    <details v-if="activity.length" class="run-history">
      <summary :aria-label="t('research.activityDetails')"><el-icon class="expand-icon"><ArrowDown /></el-icon></summary>
      <ol class="run-steps"><li v-for="(event, index) in activity" :key="index">{{ describe(event) }}</li></ol>
    </details>
    <span v-if="run.error && run.state !== 'cancelled'" class="run-error" role="status">{{ t(run.error === 'agent_execution_failed' ? 'research.agentFailed' : 'research.runFailed') }}</span>
  </section>
</template>
<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowDown } from '@element-plus/icons-vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  run: { type: Object, required: true },
  createdAt: { type: String, default: '' },
  streaming: { type: Boolean, default: false },
  cancelable: { type: Boolean, default: false }
})
defineEmits(['cancel'])
const { t, te } = useI18n()
const now = ref(Date.now())
const active = computed(() => ['submitting', 'queued', 'in_progress', 'waiting_approval'].includes(props.run.state))
const state = computed(() => props.streaming && props.run.state === 'completed' ? 'in_progress' : props.run.state)
const activity = computed(() => props.run.activity || [])
const latest = computed(() => activity.value.at(-1))
const headline = computed(() => {
  if (props.run.state === 'waiting_approval') return t('research.progressApproval')
  if (props.run.state === 'queued') return t('research.progressQueued')
  if (props.run.state === 'submitting') return t('research.progressSubmitting')
  if (props.run.state === 'failed') return t('research.progressFailed')
  if (props.run.state === 'cancelled') return t('research.progressCancelled')
  if (props.run.state === 'completed' && !props.streaming) return t('research.progressCompleted')
  if (props.streaming || latest.value?.stage === 'respond') return t('research.progressResponding')
  return t('research.progressWorking')
})
watch(active, (running, _, onCleanup) => {
  if (!running) return
  now.value = Date.now()
  const timer = setInterval(() => { now.value = Date.now() }, 1000)
  onCleanup(() => clearInterval(timer))
}, { immediate: true })
const caption = computed(() => {
  const startedAt = Date.parse(props.run.createdAt || props.createdAt)
  const endedAt = active.value ? now.value : Date.parse(props.run.updatedAt)
  const duration = props.run.durationMs ?? endedAt - startedAt
  if (!Number.isFinite(duration)) return ''
  return t('research.elapsed', { seconds: Math.max(0, active.value ? Math.floor(duration / 1000) : Math.round(duration / 1000)) })
})
function describe(event) {
  const category = event.type?.startsWith('analysis.') ? 'plan' : event.type?.startsWith('workflow.') ? 'workflow' : 'tool'
  const stage = event.stage || event.type?.split('.').at(-1)
  const stageKey = 'research.stage.' + stage
  return [event.label || t('research.activityType.' + category), te(stageKey) ? t(stageKey) : ''].filter(Boolean).join(' · ')
}
</script>
<style scoped>
.run-status{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-height:30px;margin:0 0 7px;color:var(--theme-text);font-size:13px;line-height:1.4}.run-status strong{color:var(--theme-dark);font-size:13px;font-weight:600}.run-indicator{flex:none;display:flex;align-items:center;gap:3px;width:14px;height:16px;color:var(--theme-primary)}.run-indicator i{width:3px;height:6px;border-radius:2px;background:currentColor;opacity:.48}.busy .run-indicator i{animation:run-pulse 850ms ease-in-out infinite alternate}.busy .run-indicator i:nth-child(2){height:11px;animation-delay:140ms}.busy .run-indicator i:nth-child(3){height:8px;animation-delay:280ms}.run-elapsed{color:var(--theme-muted);font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap}.run-cancel{border:0;border-radius:6px;padding:3px 7px;background:var(--theme-bg);color:var(--theme-muted);font:inherit;font-size:11px;cursor:pointer}.run-cancel:hover{background:var(--theme-soft);color:var(--theme-dark)}.run-history{display:block;flex-basis:100%;margin-left:22px}.run-history summary{display:inline-grid;width:24px;height:24px;place-items:center;color:var(--theme-muted);cursor:pointer;list-style:none}.run-history summary::-webkit-details-marker{display:none}.expand-icon{font-size:12px;transition:transform 160ms ease}.run-history[open] .expand-icon{transform:rotate(180deg)}.run-steps{display:grid;gap:7px;width:min(560px,100%);min-width:260px !important;max-width:100%;max-height:260px;overflow:auto;box-sizing:border-box;margin:7px 0 0;padding:12px 14px 12px 30px;border:1px solid var(--theme-line);border-radius:10px;background:var(--theme-surface);color:var(--theme-text);font-size:12px;line-height:1.55;box-shadow:0 5px 18px rgba(var(--theme-rgb), .05)}.run-error{color:var(--status-danger);font-size:12px}.failed .run-indicator{color:var(--status-danger)}.cancelled .run-indicator{color:var(--theme-muted)}.completed .run-indicator{color:var(--status-success)}.waiting_approval .run-indicator{color:var(--status-warning)}.failed .run-indicator i,.cancelled .run-indicator i,.completed .run-indicator i,.waiting_approval .run-indicator i{height:4px;opacity:.8;animation:none}@keyframes run-pulse{from{transform:scaleY(.55);opacity:.48}to{transform:scaleY(1);opacity:1}}@media(prefers-reduced-motion:reduce){.run-indicator i{animation:none;opacity:.75}.expand-icon{transition:none}}
</style>
