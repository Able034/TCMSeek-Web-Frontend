<template>
  <div class="run-status">
    <details v-if="activity.length">
      <summary :class="state">
        {{ caption }}
        <el-icon class="expand-icon"><ArrowDown /></el-icon>
      </summary>
      <ol class="run-steps">
        <li v-for="(event, index) in activity" :key="index">{{ describe(event) }}</li>
      </ol>
    </details>
    <span v-else :class="state">{{ caption }}</span>
    <div v-if="run.error" class="run-error" :title="run.error" role="status">
      {{ t(run.error === 'agent_execution_failed' ? 'research.agentFailed' : 'research.runFailed') }}
    </div>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { ArrowDown } from '@element-plus/icons-vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  run: { type: Object, required: true },
  createdAt: { type: String, default: '' },
  streaming: { type: Boolean, default: false }
})
const { t, te } = useI18n()
const now = ref(Date.now())
const active = computed(() => ['submitting', 'queued', 'in_progress', 'waiting_approval'].includes(props.run.state))
const state = computed(() => props.streaming && props.run.state === 'completed' ? 'in_progress' : props.run.state)
const activity = computed(() => (props.run.activity || []).filter((event) =>
  event.type !== 'analysis.plan' || event.stage !== 'respond' || event.label
))

watch(active, (running, _, onCleanup) => {
  if (!running) return
  now.value = Date.now()
  const timer = setInterval(() => { now.value = Date.now() }, 1000)
  onCleanup(() => clearInterval(timer))
}, { immediate: true })

const caption = computed(() => {
  const status = t(`research.state.${state.value}`)
  const startedAt = Date.parse(props.run.createdAt || props.createdAt)
  const endedAt = active.value ? now.value : Date.parse(props.run.updatedAt)
  const duration = props.run.durationMs ?? endedAt - startedAt
  if (!Number.isFinite(duration)) return status
  const seconds = Math.max(0, active.value ? Math.floor(duration / 1000) : Math.round(duration / 1000))
  return `${status} · ${t('research.elapsed', { seconds })}`
})

function describe(event) {
  const category = event.type.startsWith('analysis.') ? 'plan' : event.type.startsWith('workflow.') ? 'workflow' : 'tool'
  const stage = event.stage || event.type.split('.').at(-1)
  const stageKey = `research.stage.${stage}`
  return [event.label || t(`research.activityType.${category}`), te(stageKey) ? t(stageKey) : event.stage]
    .filter(Boolean).join(' · ')
}
</script>

<style scoped>
.run-status {
  padding-bottom: 9px;
  margin-bottom: 12px;
  border-bottom: 1px solid #dce8e2;
  color: #536a61;
  font-size: 13px;
  line-height: 1.5;
}

summary {
  display: flex;
  align-items: center;
  gap: 6px;
  width: fit-content;
  cursor: pointer;
  list-style: none;
}

summary::-webkit-details-marker {
  display: none;
}

details[open] .expand-icon {
  transform: rotate(180deg);
}

.in_progress {
  color: #1a5f4a;
}

.waiting_approval {
  color: #805a17;
}

.failed,
.run-error {
  color: #b42318;
}

.run-error,
.run-steps {
  margin-top: 6px;
}

.run-steps {
  margin-bottom: 0;
  padding-inline-start: 20px;
}
</style>
