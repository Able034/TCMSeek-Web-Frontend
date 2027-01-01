<template>
  <div class="graph">
    <div class="chart-frame">
      <div ref="container" class="chart" :aria-label="t('graph.visualizationTitle')" role="img"></div>
      <el-button-group class="zoom-controls">
        <el-button :icon="ZoomIn" :title="t('graph.zoomIn')" :aria-label="t('graph.zoomIn')" @click="zoom(1.25)" />
        <el-button :icon="ZoomOut" :title="t('graph.zoomOut')" :aria-label="t('graph.zoomOut')" @click="zoom(0.8)" />
        <el-button :icon="RefreshRight" :title="t('graph.resetView')" :aria-label="t('graph.resetView')" @click="resetView" />
      </el-button-group>
      <label class="edge-toggle">
        <input v-model="showEdges" type="checkbox" /> {{ t('graph.edgeLabels') }}
      </label>
    </div>
    <aside class="inspector" :aria-label="t('graph.overview')">
      <template v-if="detail">
        <div class="inspector-heading">
          <h2>{{ t(detail.node ? 'graph.nodeProperties' : 'graph.relationshipProperties') }}</h2>
          <button v-if="pinned" type="button" @click="pinned = null; hovered = null">{{ t('graph.releaseDetails') }}</button>
        </div>
        <h3>{{ detail.node ? detail.node.label : detail.edge.relation }}</h3>
        <div v-if="detail.node" class="badges">
          <span v-for="label in detail.node.labels" :key="label" :style="{ backgroundColor: categoryColor(detail.node) }">{{ label }}</span>
        </div>
        <p v-else class="endpoints">{{ nodesById.get(detail.edge.source)?.label }} → {{ nodesById.get(detail.edge.target)?.label }}</p>
        <dl v-if="propertyEntries.length" class="properties">
          <template v-for="[name, value] in propertyEntries" :key="name">
            <dt>{{ name }}</dt>
            <dd>{{ displayProperty(value) }}</dd>
          </template>
        </dl>
        <p v-else class="hint">{{ t('common.noData') }}</p>
      </template>
      <template v-else>
        <h2>{{ t('graph.overview') }}</h2>
        <h3>{{ t('graph.nodeLabels') }}</h3>
        <div class="badges">
          <span v-for="[label, group] in labelCounts" :key="label" :style="{ backgroundColor: group.color }">{{ label }} ({{ group.count }})</span>
        </div>
        <h3>{{ t('graph.relationshipTypes') }}</h3>
        <div class="badges relationship-badges">
          <span v-for="[relation, count] in relationCounts" :key="relation">{{ relation }} ({{ count }})</span>
        </div>
        <p class="counts">{{ graph.nodeCount }} {{ t('common.nodes') }} · {{ graph.edgeCount }} {{ t('common.edges') }}</p>
      </template>
    </aside>
    <p class="hint graph-hint">{{ t('common.graphTips') }} · {{ t('graph.pinDetails') }} · {{ t('common.doubleClickNode') }}</p>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { RefreshRight, ZoomIn, ZoomOut } from '@element-plus/icons-vue'
import { useI18n } from 'vue-i18n'
import * as echarts from 'echarts'
import { useTheme } from '@/composables/useTheme'

const props = defineProps({
  graph: { type: Object, required: true },
  entityTypes: { type: Object, required: true },
  showLabels: Boolean
})
const emit = defineEmits(['recenter'])
const { t } = useI18n()
const { isDark } = useTheme()
const edgeText = computed(() => isDark.value ? '#c4cfde' : '#56626e')
const container = ref(null)
const seriesId = 'neo4j-graph'
const showEdges = ref(false)
const hovered = shallowRef(null)
const pinned = shallowRef(null)
const detail = computed(() => hovered.value || pinned.value)
const nodesById = computed(() => new Map(props.graph.nodes.map(node => [node.id, node])))
const categoryColor = node => props.entityTypes[node.type]?.color || '#a9b4be'
const labelCounts = computed(() => {
  const groups = new Map()
  for (const node of props.graph.nodes) {
    for (const label of node.labels || []) {
      const group = groups.get(label) || { count: 0, color: label === 'CoreHerb' ? '#f29869' : categoryColor(node) }
      group.count++
      groups.set(label, group)
    }
  }
  return [...groups].sort(([a], [b]) => a.localeCompare(b))
})
const relationCounts = computed(() => {
  const groups = new Map()
  for (const edge of props.graph.links) groups.set(edge.relation, (groups.get(edge.relation) || 0) + 1)
  return [...groups].sort(([a], [b]) => a.localeCompare(b))
})
const propertyEntries = computed(() => {
  const properties = detail.value?.node?.properties || detail.value?.edge?.properties || {}
  return Object.entries(properties).sort(([a], [b]) => a.localeCompare(b))
})
let chart
let resizeObserver

function displayProperty(value) {
  if (typeof value === 'string') return value
  return JSON.stringify(value, null, 2)
}

function inspect(event) {
  if (event.dataType === 'node') return { node: event.data.node }
  if (event.dataType === 'edge') return { edge: event.data.edge }
  return null
}

function getPositions(nodes) {
  const positions = new Map()
  const groups = new Map()
  for (const node of nodes) {
    if (node.isCenter) continue
    if (!groups.has(node.type)) groups.set(node.type, [])
    groups.get(node.type).push(node)
  }
  const extent = 18 * Math.sqrt(nodes.length)
  const goldenFraction = (3 - Math.sqrt(5)) / 2
  let startAngle = 0
  for (const group of groups.values()) {
    const span = 2 * Math.PI * group.length / (nodes.length - 1)
    group.forEach((node, index) => {
      const fraction = (0.5 + index * goldenFraction) % 1
      const angle = startAngle + span * fraction
      const radius = extent * Math.sqrt((index + 1) / group.length)
      positions.set(node.id, { x: radius * Math.cos(angle), y: radius * Math.sin(angle) })
    })
    startAngle += span
  }
  return positions
}

function renderGraph() {
  if (!chart) return
  const { nodes, links } = props.graph
  // ECharts computes pairwise forces. Start with static coordinates for larger graphs.
  const useForce = nodes.length <= 200
  const positions = getPositions(nodes)
  const degree = new Map(nodes.map(node => [node.id, 0]))
  for (const { source, target } of links) {
    degree.set(source, degree.get(source) + 1)
    degree.set(target, degree.get(target) + 1)
  }
  chart.setOption({
    animation: false,
    series: [{
      id: seriesId,
      type: 'graph',
      layout: useForce ? 'force' : 'none',
      force: { repulsion: [125, 300], edgeLength: [58, 116], gravity: 0.12 },
      left: '9%',
      right: '9%',
      top: '12%',
      bottom: '12%',
      roam: true,
      draggable: true,
      scaleLimit: { min: 0.25, max: 8 },
      nodeScaleRatio: 0.7,
      label: { show: props.showLabels, position: 'inside', color: '#172630', width: 24, overflow: 'truncate', fontSize: 8 },
      edgeLabel: { show: showEdges.value, formatter: ({ data }) => data.edge.relation, fontSize: 8, color: edgeText.value },
      emphasis: { focus: 'adjacency', label: { show: true }, edgeLabel: { show: true }, lineStyle: { width: 2, opacity: 0.95 } },
      lineStyle: { color: '#8191a2', opacity: 0.52, width: 0.8 },
      edgeSymbol: ['none', 'arrow'],
      edgeSymbolSize: 7,
      data: nodes.map(node => ({
        id: node.id,
        name: node.label,
        node,
        ...(positions.get(node.id) || { x: 0, y: 0 }),
        fixed: node.isCenter,
        symbolSize: node.isCenter ? 52 : Math.min(39, 29 + degree.get(node.id)),
        itemStyle: {
          color: categoryColor(node),
          borderColor: node.isCenter ? '#962e08' : echarts.color.lift(categoryColor(node), -0.23),
          borderWidth: node.isCenter ? 2.5 : 1
        },
        label: node.isCenter ? { show: true, fontWeight: 'bold', fontSize: 12, width: 46 } : undefined
      })),
      autoCurveness: true,
      links: links.map(edge => ({ id: edge.id, source: edge.source, target: edge.target, edge }))
    }]
  }, { notMerge: true })
}

function zoom(factor) {
  if (!chart) return
  const { zoom: current = 1, scaleLimit } = chart.getOption().series[0]
  const next = Math.max(scaleLimit.min, Math.min(scaleLimit.max, current * factor))
  chart.setOption({ series: [{ id: seriesId, zoom: next }] })
}

function resetView() {
  chart?.setOption({ series: [{ id: seriesId, center: null, zoom: 1 }] })
}

onMounted(() => {
  chart = echarts.init(container.value, null, { renderer: 'canvas' })
  chart.on('dblclick', { dataType: 'node' }, event => emit('recenter', event.data.node))
  chart.on('mouseover', event => { hovered.value = inspect(event) })
  chart.on('mouseout', () => { hovered.value = null })
  chart.on('globalout', () => { hovered.value = null })
  chart.on('click', event => { pinned.value = inspect(event) })
  chart.getZr().on('click', event => {
    if (!event.target) pinned.value = null
  })
  resizeObserver = new ResizeObserver(() => chart?.resize())
  resizeObserver.observe(container.value)
  renderGraph()
})

watch(() => props.graph, () => {
  hovered.value = null
  pinned.value = null
  renderGraph()
})
watch(() => props.showLabels, show => {
  chart?.setOption({ series: [{ id: seriesId, label: { show } }] })
})
watch(edgeText, color => {
  chart?.setOption({ series: [{ id: seriesId, edgeLabel: { color } }] })
})
watch(showEdges, show => {
  chart?.setOption({ series: [{ id: seriesId, edgeLabel: { show } }] })
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  chart?.dispose()
  chart = null
})
</script>

<style scoped>
.graph {
  --graph-height: clamp(460px, 65vh, 720px);
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(260px, 29%);
  gap: 10px;
}

.chart-frame {
  position: relative;
  border: 1px solid var(--theme-line);
  border-radius: 4px;
  overflow: hidden;
  background: var(--theme-surface);
}

.chart {
  width: 100%;
  height: var(--graph-height);
}

.zoom-controls {
  position: absolute;
  bottom: 12px;
  right: 12px;
}

.edge-toggle {
  position: absolute;
  top: 10px;
  right: 12px;
  background: var(--el-bg-color);
  border: 1px solid var(--theme-line);
  border-radius: 4px;
  padding: 5px 8px;
  font-size: 0.78rem;
}

.inspector {
  height: var(--graph-height);
  overflow: auto;
  padding: 17px;
  border: 1px solid var(--theme-line);
  border-radius: 4px;
  background: var(--el-bg-color);
  color: var(--el-text-color-primary);
  overflow-wrap: anywhere;
}

.inspector-heading {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 10px;
}

.inspector-heading button {
  color: var(--theme-dark);
  background: transparent;
  border: 0;
  cursor: pointer;
  padding: 0;
}

.inspector h2 { font-size: 1.15rem; font-weight: 600; margin: 0; }
.inspector h3 { font-size: 0.95rem; margin: 20px 0 8px; }
.badges { display: flex; flex-wrap: wrap; gap: 6px; }
.badges span { border-radius: 14px; padding: 3px 9px; font-weight: 600; font-size: 0.76rem; }
.relationship-badges span { background: var(--theme-soft); border-radius: 4px; }
.counts { margin: 22px 0 0; font-size: 0.9rem; }
.endpoints { font-size: 0.85rem; }
.properties { margin-top: 14px; }
.properties dt { color: var(--el-text-color-regular); font: 600 0.76rem monospace; }
.properties dd {
  white-space: pre-wrap;
  margin: 3px 0 10px;
  padding: 6px 0 10px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  font-size: 0.84rem;
}

.hint {
  color: var(--el-text-color-regular);
  margin: 8px 0 0;
  font-size: 0.85rem;
}

.graph-hint { grid-column: 1 / -1; }

@media (max-width: 760px) {
  .graph { grid-template-columns: minmax(0, 1fr); }
  .inspector { height: auto; max-height: 360px; }
}
</style>
