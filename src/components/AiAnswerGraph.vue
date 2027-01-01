<template>
  <figure class="answer-graph">
    <figcaption>
      <strong>{{ t('home.features.graphTitle') }}</strong>
      <small v-if="graph.displayedTargets < graph.totalTargets">
        {{ t('qa.displayInfo', { displayed: graph.displayedTargets, total: graph.totalTargets }) }}
      </small>
    </figcaption>
    <div ref="canvas" class="graph-canvas" role="img" :aria-label="t('graph.visualizationTitle')"></div>
    <small>{{ t('common.graphTips') }}</small>
  </figure>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import * as echarts from 'echarts'
import { useTheme } from '@/composables/useTheme'

const props = defineProps({
  graph: { type: Object, required: true }
})

const { t } = useI18n()
const { isDark } = useTheme()
const labelColor = computed(() => isDark.value ? '#e5eaf3' : '#303133')
const canvas = ref(null)
let chart
let resizeObserver

const renderGraph = () => {
  if (!chart) return
  const { nodes, edges, mainName, mainType } = props.graph
  chart.setOption({
    tooltip: {
      renderMode: 'richText',
      formatter: ({ data, dataType }) => dataType === 'edge' ? data.value : data.fullLabel
    },
    series: [{
      type: 'graph',
      layout: 'force',
      roam: true,
      draggable: true,
      scaleLimit: { min: 0.4, max: 4 },
      label: { show: true, position: 'right', color: labelColor.value },
      emphasis: { focus: 'adjacency' },
      data: nodes.map((node) => {
        const fullLabel = node.label || node.id
        const isSource = node.type === 'herb' || (node.label === mainName && node.type === mainType)
        return {
          id: node.id,
          name: fullLabel.length > 24 ? fullLabel.slice(0, 24) + '…' : fullLabel,
          fullLabel,
          symbolSize: isSource ? 32 : 22,
          itemStyle: { color: isSource ? '#2d8659' : '#6478bc' }
        }
      }),
      links: (edges || []).map((edge) => ({
        source: edge.source,
        target: edge.target,
        value: edge.type || ''
      })),
      force: { repulsion: 120, gravity: 0.1, edgeLength: [45, 100] }
    }]
  }, { notMerge: true })
}

onMounted(() => {
  chart = echarts.init(canvas.value, null, { renderer: 'canvas' })
  resizeObserver = new ResizeObserver(() => chart?.resize())
  resizeObserver.observe(canvas.value)
  renderGraph()
})

watch(() => props.graph, renderGraph)
watch(labelColor, color => chart?.setOption({ series: [{ label: { color } }] }))

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  chart?.dispose()
  chart = null
})
</script>

<style scoped>
.answer-graph {
  margin: 12px 0 2px;
  padding: 10px;
  border: 1px solid var(--theme-line);
  border-radius: 8px;
  background: var(--theme-bg);
}

figcaption {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
  color: var(--theme-dark);
}

.graph-canvas {
  width: 100%;
  height: clamp(220px, 40vh, 340px);
}

small {
  color: var(--theme-text);
  font-size: 12px;
}
</style>
