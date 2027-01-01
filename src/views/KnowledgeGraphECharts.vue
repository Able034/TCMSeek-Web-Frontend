<template>
  <main class="neo4j-page">
    <header class="page-heading">
      <h1>{{ t('nav.knowledgeGraph') }}</h1>
    </header>

    <section class="graph-panel">
      <form class="search-row" @submit.prevent="buildGraph">
        <el-select v-model="centerType" :aria-label="t('graph.category')" @change="changeType">
          <el-option
            v-for="(type, key) in entityTypes"
            :key="key"
            :label="t(type.label)"
            :value="key"
          />
        </el-select>
        <el-autocomplete
          :key="centerType"
          v-model="keyword"
          :aria-label="t('graph.search')"
          :placeholder="t(entityTypes[centerType].placeholder || 'graph.searchPlaceholder')"
          :fetch-suggestions="searchSuggestions"
          :trigger-on-focus="false"
          clearable
          @input="selectedNode = null"
          @select="selectedNode = $event"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
          <template #default="{ item }">
            <div class="suggestion">
              <span>{{ item.name }}</span>
              <small>{{ item.id }}</small>
            </div>
          </template>
        </el-autocomplete>
        <el-button type="primary" native-type="submit" :loading="loading" :disabled="!selectedNode || !relations.length">
          {{ t('graph.search') }}
        </el-button>
      </form>

      <div class="filters">
        <span>{{ t('graph.relationFilter') }}</span>
        <el-checkbox-group v-model="relations" :aria-label="t('graph.relationFilter')">
          <el-checkbox v-for="type in availableTargets" :key="type" :value="type">
            {{ t(entityTypes[type].label) }}
          </el-checkbox>
        </el-checkbox-group>
        <small v-if="!relations.length">{{ t('graph.selectRelations') }}</small>
      </div>
      <div class="path-controls">
        <span>{{ t('graph.depth') }}</span>
        <el-radio-group v-model="depth" :aria-label="t('graph.depth')">
          <el-radio-button v-for="hops in [1, 2, 3]" :key="hops" :value="hops">{{ hops }}</el-radio-button>
        </el-radio-group>
        <span>{{ t('graph.pathLimit') }}</span>
        <el-select v-model="pathLimit" :aria-label="t('graph.pathLimit')">
          <el-option v-for="limit in [24, 60, 120, 250]" :key="limit" :value="limit" :label="String(limit)" />
        </el-select>
      </div>
    </section>

    <section v-loading="loading" class="graph-panel results-panel" :aria-label="t('graph.visualizationTitle')">
      <template v-if="graph?.nodes.length">
        <div class="results-toolbar">
          <div class="graph-summary">
            <strong>{{ graph.nodes.find(node => node.isCenter)?.label }}</strong>
            <span v-if="graph.truncated" class="sample-note">{{ t('graph.pathSample', { count: loadedQuery?.pathLimit || pathLimit }) }}</span>
          </div>
          <div class="result-actions">
            <el-checkbox v-model="showLabels">{{ t('graph.showNodeLabels') }}</el-checkbox>
            <el-button :icon="Download" :loading="exporting" :disabled="loading" @click="downloadGraph">{{ t('graph.excelExport') }}</el-button>
          </div>
        </div>
        <EChartsGraph :graph="graph" :entity-types="entityTypes" :show-labels="showLabels" @recenter="recenter" />
      </template>
      <el-empty v-else :description="t(graph ? 'graph.noData' : 'graph.infoDescription')" />
    </section>
  </main>
</template>

<script setup>
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Download, Search } from '@element-plus/icons-vue'
import { useI18n } from 'vue-i18n'
import { exportNeo4jGraph, getKnowledgeGraph, searchNeo4jGraphNodes } from '@/api/knowledgeGraph'
import EChartsGraph from '@/components/EChartsGraph.vue'

const { t } = useI18n()
const entityTypes = {
  herb: {
    label: 'graph.herb', placeholder: 'graph.herbPlaceholder', color: '#f29869',
    neighbors: ['compound', 'prescription', 'medical_case', 'disease', 'syndrome', 'symptom']
  },
  prescription: {
    label: 'graph.formula', placeholder: 'graph.formulaPlaceholder', color: '#53bfdb',
    neighbors: ['herb', 'disease', 'syndrome', 'symptom', 'medical_case']
  },
  compound: {
    label: 'graph.compound', placeholder: 'graph.compoundPlaceholder', color: '#ec666c',
    neighbors: ['herb', 'gene']
  },
  gene: {
    label: 'graph.gene', placeholder: 'graph.genePlaceholder', color: '#8d7ac7',
    neighbors: ['compound', 'disease', 'syndrome', 'wm_symptom', 'pathway', 'phenotype']
  },
  disease: {
    label: 'graph.disease', placeholder: 'graph.diseasePlaceholder', color: '#8557bf',
    neighbors: ['gene', 'herb', 'syndrome', 'prescription']
  },
  symptom: {
    label: 'graph.symptom', placeholder: 'graph.symptomPlaceholder', color: '#b94180',
    neighbors: ['prescription', 'herb', 'syndrome', 'wm_symptom']
  },
  syndrome: {
    label: 'graph.syndrome', placeholder: 'graph.syndromePlaceholder', color: '#5266ba',
    neighbors: ['prescription', 'symptom', 'herb', 'gene', 'disease']
  },
  wm_symptom: {
    label: 'graph.wmSymptom', placeholder: 'graph.wmSymptomPlaceholder', color: '#167a8c',
    neighbors: ['symptom', 'gene']
  },
  pathway: { label: 'medicine.pathway.title', color: '#567226', neighbors: ['gene'] },
  phenotype: { label: 'medicine.phenotype.title', color: '#87a4b8', neighbors: ['gene'] },
  medical_case: { label: 'graph.medicalCase', color: '#d4c2a1', neighbors: ['herb', 'prescription'] }
}

const defaultRelations = type => [...entityTypes[type].neighbors]
const centerType = ref('herb')
const keyword = ref('人参')
const selectedNode = ref(null)
const relations = ref(defaultRelations(centerType.value))
const depth = ref(1)
const pathLimit = ref(24)
const loading = ref(false)
const exporting = ref(false)
const showLabels = ref(true)
const graph = shallowRef(null)
const loadedQuery = shallowRef(null)
const availableTargets = computed(() => depth.value === 1 ? entityTypes[centerType.value].neighbors : Object.keys(entityTypes))
let buildVersion = 0

watch(availableTargets, targets => {
  relations.value = relations.value.filter(type => targets.includes(type))
})

function changeType(type) {
  buildVersion++
  loading.value = false
  graph.value = null
  loadedQuery.value = null
  keyword.value = ''
  selectedNode.value = null
  relations.value = defaultRelations(type)
}

async function searchSuggestions(input, callback) {
  const center = centerType.value
  const search = input.trim()
  if (!search) {
    callback([])
    return
  }
  const isCurrent = () => center === centerType.value && input === keyword.value
  try {
    const rows = await searchNeo4jGraphNodes({ centerType: center, keyword: search })
    if (isCurrent()) callback(rows.map(row => ({ ...row, value: row.name })))
  } catch {
    if (isCurrent()) {
      callback([])
      ElMessage.error(t('graph.searchFailed'))
    }
  }
}

async function buildGraph() {
  if (loading.value || !selectedNode.value || !relations.value.length) return
  const query = {
    centerType: centerType.value,
    centerId: selectedNode.value.id,
    relations: relations.value.join(','),
    depth: depth.value,
    pathLimit: pathLimit.value
  }
  const version = ++buildVersion
  loading.value = true
  loadedQuery.value = null
  try {
    const result = await getKnowledgeGraph({ ...query, format: 'graph' })
    if (version !== buildVersion) return
    graph.value = result
    loadedQuery.value = query
  } catch {
    if (version === buildVersion) {
      graph.value = null
      ElMessage.error(t('graph.buildError'))
    }
  } finally {
    if (version === buildVersion) loading.value = false
  }
}

function recenter(node) {
  if (node.isCenter || loading.value || !entityTypes[node.type] || !node.entityId) return
  centerType.value = node.type
  keyword.value = node.label
  selectedNode.value = { id: node.entityId, name: node.label }
  relations.value = defaultRelations(node.type)
  buildGraph()
}

async function downloadGraph() {
  if (!loadedQuery.value || exporting.value) return
  exporting.value = true
  try {
    const blob = await exportNeo4jGraph(loadedQuery.value)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'knowledge-graph-neo4j.xlsx'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch {
    ElMessage.error(t('graph.excelExportFailed'))
  } finally {
    exporting.value = false
  }
}

onMounted(async () => {
  const version = buildVersion
  loading.value = true
  try {
    const matches = await searchNeo4jGraphNodes({ centerType: 'herb', keyword: '人参' })
    if (buildVersion !== version || keyword.value !== '人参' || selectedNode.value) return
    // The graph has two exact matches. HERB_1020 is the one with existing relationships.
    selectedNode.value = matches.find(node => node.id === 'HERB_1020')
      || matches.find(node => node.name === '人参')
    if (!selectedNode.value) graph.value = { nodes: [], links: [] }
  } catch {
    if (buildVersion === version) ElMessage.error(t('graph.searchFailed'))
  } finally {
    if (buildVersion === version) loading.value = false
  }
  if (buildVersion === version && selectedNode.value) await buildGraph()
})
</script>

<style scoped>
.neo4j-page {
  max-width: 1360px;
  margin: 0 auto;
  padding: 104px 24px 48px;
}

.results-toolbar, .result-actions, .graph-summary, .filters, .path-controls {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.page-heading {
  margin-bottom: 20px;
}

.page-heading h1 {
  margin: 0;
  color: var(--theme-dark);
  font-size: clamp(1.65rem, 4vw, 2.25rem);
}

.graph-panel {
  background: var(--el-bg-color);
  border: 1px solid var(--theme-line);
  border-radius: 14px;
  padding: 18px;
  margin-bottom: 16px;
}

.search-row {
  display: grid;
  grid-template-columns: minmax(140px, 190px) minmax(0, 1fr) auto;
  gap: 12px;
}

.search-row :deep(.el-autocomplete) {
  width: 100%;
}

.suggestion {
  display: flex;
  flex-direction: column;
  padding: 4px 0;
  line-height: 1.35;
}

.suggestion small, .graph-summary span, .filters small {
  color: var(--el-text-color-regular);
}

.filters {
  margin-top: 14px;
}

.filters :deep(.el-checkbox) {
  margin-right: 16px;
}

.path-controls { margin-top: 8px; }
.path-controls :deep(.el-select) { width: 80px; }
.sample-note { font-size: 0.85rem; }

.results-toolbar {
  justify-content: space-between;
  margin-bottom: 12px;
}

@media (max-width: 570px) {
  .neo4j-page { padding-inline: 12px; }
  .search-row { grid-template-columns: minmax(0, 1fr) auto; }
  .search-row :deep(.el-select) { grid-column: 1 / -1; }
}
</style>
