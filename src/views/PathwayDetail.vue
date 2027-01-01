<template>
  <div class="pathway-detail-page">
    <div class="container">
      <!-- 返回按钮 -->
      <div class="back-button-wrapper">
        <button class="back-button" @click="goBack">
          <el-icon><ArrowLeft /></el-icon>
          {{ $t('common.back') }}
        </button>
      </div>

      <!-- 加载状态 -->
      <div v-if="loading" class="loading-container">
        <el-icon class="loading-icon"><Loading /></el-icon>
        <p>{{ $t('common.loading') }}...</p>
      </div>

      <!-- 内容区域 -->
        <div v-else-if="pathway" class="content-wrapper">
          <!-- 基本信息卡片 -->
          <div class="card detail-header" id="pathway-overview">
          <div class="header-icon">
            <el-icon><WindPower /></el-icon>
          </div>
          <div class="header-content">
            <h1 class="pathway-name">{{ pathway.name }}</h1>
            <div class="pathway-meta">
              <span class="meta-item">
                <el-icon><Ticket /></el-icon>
                <strong>{{ $t('medicine.pathway.id') }}:</strong>
                {{ pathway.pathwayId }}
              </span>
              <span class="meta-item">
                <el-icon><Document /></el-icon>
                <strong>{{ $t('medicine.pathway.source') }}:</strong>
                {{ pathway.source || 'KEGG' }}
              </span>
            </div>
            <div class="external-links">
              <a 
                :href="`https://www.kegg.jp/entry/${pathway.pathwayId}`" 
                target="_blank"
                rel="noopener noreferrer"
                class="external-link"
              >
                <el-icon><Link /></el-icon>
                KEGG
              </a>
              <a 
                :href="`https://www.pathwaycommons.org/pc12/search?q=${pathway.pathwayId}`" 
                target="_blank"
                rel="noopener noreferrer"
                class="external-link"
              >
                <el-icon><Link /></el-icon>
                Pathway Commons
              </a>
              <a 
                :href="`https://www.wikipathways.org/`" 
                target="_blank"
                rel="noopener noreferrer"
                class="external-link"
              >
                <el-icon><Link /></el-icon>
                WikiPathways
              </a>
            </div>
          </div>
        </div>

        <!-- 统计信息卡片 -->
          <div class="card statistics-card" id="pathway-stats">
          <h2>{{ $t('medicine.pathway.statistics') }}</h2>
          <div class="stats-grid">
            <div class="stat-item">
              <div class="stat-icon">
                <el-icon><Finished /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ statistics.targetCount || 0 }}</div>
                <div class="stat-label">{{ $t('medicine.pathway.relatedGenes') }}</div>
              </div>
            </div>
            <div class="stat-item">
              <div class="stat-icon">
                <el-icon><CollectionTag /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ statistics.compoundCount || 0 }}</div>
                <div class="stat-label">{{ $t('medicine.pathway.relatedCompounds') }}</div>
              </div>
            </div>
            <div class="stat-item">
              <div class="stat-icon">
                <el-icon><Orange /></el-icon>
              </div>
              <div class="stat-content">
                <div class="stat-value">{{ statistics.herbCount || 0 }}</div>
                <div class="stat-label">{{ $t('medicine.pathway.relatedHerbs') }}</div>
              </div>
            </div>
          </div>
        </div>

        <!-- Tabs 选项卡 -->
          <div class="card tabs-card" id="pathway-related">
          <el-tabs v-model="activeTab" @tab-click="handleTabClick">
            <!-- 关联靶标/基因 Tab -->
            <el-tab-pane 
              :label="$t('medicine.pathway.relatedTargets')" 
              name="targets"
            >
              <div class="tab-content">
                <!-- 搜索框 -->
                <div class="search-bar-inline">
                  <el-input
                    v-model="targetsKeyword"
                    :placeholder="$t('medicine.pathway.searchTargets')"
                    clearable
                    @clear="loadTargets"
                    @keyup.enter="loadTargets"
                  >
                    <template #prefix>
                      <el-icon><Search /></el-icon>
                    </template>
                  </el-input>
                  <el-button type="primary" @click="loadTargets">
                    {{ $t('common.search') }}
                  </el-button>
                </div>

                <!-- 加载状态 -->
                <div v-if="targetsLoading" class="loading-state">
                  <el-icon class="loading-icon"><Loading /></el-icon>
                  <p>{{ $t('common.loading') }}...</p>
                </div>

                <!-- 空数据 -->
                <div v-else-if="targets.length === 0" class="empty-state">
                  <el-icon class="empty-icon"><Document /></el-icon>
                  <p>{{ $t('common.noData') }}</p>
                </div>

                <!-- 数据表格 -->
                <div v-else class="related-table-wrapper">
                  <table class="related-table">
                    <thead>
                      <tr>
                        <th>{{ $t('medicine.gene.id') }}</th>
                        <th>{{ $t('medicine.gene.symbol') }}</th>
                        <th>{{ $t('medicine.gene.uniprotId') }}</th>
                        <th>{{ $t('medicine.gene.ensemblId') }}</th>
                        <th>{{ $t('medicine.gene.description') }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr 
                        v-for="target in targets" 
                        :key="target.tcmTarId"
                        @click="goToGeneDetail(target.tcmTarId)"
                        class="clickable-row"
                      >
                        <td class="id-cell">{{ target.tcmTarId }}</td>
                        <td class="symbol-cell">
                          <strong>{{ target.symbol || '-' }}</strong>
                        </td>
                        <td>{{ target.uniprotId || '-' }}</td>
                        <td>{{ target.ensemblId || '-' }}</td>
                        <td class="description-cell">{{ target.description || '-' }}</td>
                      </tr>
                    </tbody>
                  </table>

                  <!-- 分页 -->
                  <div class="pagination-wrapper">
                    <el-pagination
                      v-model:current-page="targetsPagination.page"
                      :page-size="targetsPagination.pageSize"
                      :total="targetsPagination.total"
                      layout="total, prev, pager, next, jumper"
                      @current-change="handleTargetsPageChange"
                      background
                    />
                  </div>
                </div>
              </div>
            </el-tab-pane>

            <!-- 影响此通路的化合物 Tab -->
            <el-tab-pane 
              :label="$t('medicine.pathway.relatedCompounds')" 
              name="compounds"
            >
              <div class="tab-content">
                <!-- 搜索框 -->
                <div class="search-bar-inline">
                  <el-input
                    v-model="compoundsKeyword"
                    :placeholder="$t('medicine.pathway.searchCompounds')"
                    clearable
                    @clear="loadCompounds"
                    @keyup.enter="loadCompounds"
                  >
                    <template #prefix>
                      <el-icon><Search /></el-icon>
                    </template>
                  </el-input>
                  <el-button type="primary" @click="loadCompounds">
                    {{ $t('common.search') }}
                  </el-button>
                </div>

                <!-- 加载状态 -->
                <div v-if="compoundsLoading" class="loading-state">
                  <el-icon class="loading-icon"><Loading /></el-icon>
                  <p>{{ $t('common.loading') }}...</p>
                </div>

                <!-- 空数据 -->
                <div v-else-if="compounds.length === 0" class="empty-state">
                  <el-icon class="empty-icon"><Document /></el-icon>
                  <p>{{ $t('common.noData') }}</p>
                </div>

                <!-- 数据表格 -->
                <div v-else class="related-table-wrapper">
                  <table class="related-table">
                    <thead>
                      <tr>
                        <th>InChIKey</th>
                        <th>{{ $t('medicine.compound.molecularFormula') }}</th>
                        <th>{{ $t('medicine.compound.molecularWeight') }}</th>
                        <th>{{ $t('medicine.compound.pubchemCid') }}</th>
                        <th>{{ $t('medicine.pathway.targetCount') }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr 
                        v-for="compound in compounds" 
                        :key="compound.inchikey"
                        @click="goToCompoundDetail(compound.inchikey)"
                        class="clickable-row"
                      >
                        <td class="id-cell">{{ compound.inchikey }}</td>
                        <td>{{ compound.molecularFormula || '-' }}</td>
                        <td>{{ compound.molecularWeight ? compound.molecularWeight.toFixed(2) : '-' }}</td>
                        <td>{{ compound.pubchemCid || '-' }}</td>
                        <td>
                          <span class="count-badge">{{ compound.targetCount || 0 }}</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <!-- 分页 -->
                  <div class="pagination-wrapper">
                    <el-pagination
                      v-model:current-page="compoundsPagination.page"
                      :page-size="compoundsPagination.pageSize"
                      :total="compoundsPagination.total"
                      layout="total, prev, pager, next, jumper"
                      @current-change="handleCompoundsPageChange"
                      background
                    />
                  </div>
                </div>
              </div>
            </el-tab-pane>

            <!-- 影响此通路的中药 Tab -->
            <el-tab-pane 
              :label="$t('medicine.pathway.relatedHerbs')" 
              name="herbs"
            >
              <div class="tab-content">
                <!-- 搜索框 -->
                <div class="search-bar-inline">
                  <el-input
                    v-model="herbsKeyword"
                    :placeholder="$t('medicine.pathway.searchHerbs')"
                    clearable
                    @clear="loadHerbs"
                    @keyup.enter="loadHerbs"
                  >
                    <template #prefix>
                      <el-icon><Search /></el-icon>
                    </template>
                  </el-input>
                  <el-button type="primary" @click="loadHerbs">
                    {{ $t('common.search') }}
                  </el-button>
                </div>

                <!-- 加载状态 -->
                <div v-if="herbsLoading" class="loading-state">
                  <el-icon class="loading-icon"><Loading /></el-icon>
                  <p>{{ $t('common.loading') }}...</p>
                </div>

                <!-- 空数据 -->
                <div v-else-if="herbs.length === 0" class="empty-state">
                  <el-icon class="empty-icon"><Document /></el-icon>
                  <p>{{ $t('common.noData') }}</p>
                </div>

                <!-- 数据表格 -->
                <div v-else class="related-table-wrapper">
                  <table class="related-table">
                    <thead>
                      <tr>
                        <th>{{ $t('medicine.herb.id') }}</th>
                        <th>{{ $t('medicine.herb.name') }}</th>
                        <th>{{ $t('medicine.herb.pinyin') }}</th>
                        <th>{{ $t('medicine.pathway.compoundCount') }}</th>
                        <th>{{ $t('medicine.pathway.targetCount') }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr 
                        v-for="herb in herbs" 
                        :key="herb.tcmHerbId"
                        @click="goToHerbDetail(herb.tcmHerbId)"
                        class="clickable-row"
                      >
                        <td class="id-cell">{{ herb.tcmHerbId }}</td>
                        <td class="name-cell">
                          <strong>{{ herb.herbNameZh || '-' }}</strong>
                        </td>
                        <td>{{ herb.pinyinName || '-' }}</td>
                        <td>
                          <span class="count-badge">{{ herb.compoundCount || 0 }}</span>
                        </td>
                        <td>
                          <span class="count-badge">{{ herb.targetCount || 0 }}</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  <!-- 分页 -->
                  <div class="pagination-wrapper">
                    <el-pagination
                      v-model:current-page="herbsPagination.page"
                      :page-size="herbsPagination.pageSize"
                      :total="herbsPagination.total"
                      layout="total, prev, pager, next, jumper"
                      @current-change="handleHerbsPageChange"
                      background
                    />
                  </div>
                </div>
              </div>
            </el-tab-pane>

            <!-- 知识图谱 Tab -->
            <el-tab-pane 
              :label="$t('medicine.pathway.knowledgeGraph')" 
              name="graph"
            >
              <div class="tab-content">
                <div v-if="graphLoading" class="loading-state">
                  <el-icon class="loading-icon"><Loading /></el-icon>
                  <p>{{ $t('common.loading') }}...</p>
                </div>
                <div v-else-if="!graphData.nodes || graphData.nodes.length === 0" class="empty-state">
                  <el-icon class="empty-icon"><Share /></el-icon>
                  <p>{{ $t('common.noData') }}</p>
                </div>
                <div v-else class="graph-container">
                  <SigmaGraph 
                    :data="graphData"
                    :center-id="pathway.pathwayId"
                    :height="600"
                  />
                </div>
              </div>
            </el-tab-pane>
          </el-tabs>
        </div>

        <AnchorNavigation :sections="anchorSections" />
      </div>

      <!-- 错误状态 -->
      <div v-else class="error-container">
        <el-icon class="error-icon"><WarnTriangleFilled /></el-icon>
        <p>{{ $t('common.loadFailed') }}</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { ElMessage } from 'element-plus'
import {
  ArrowLeft, Loading, WindPower, Ticket, Document, Link,
  Finished, CollectionTag, Orange, Search, WarnTriangleFilled, Share
} from '@element-plus/icons-vue'
import {
  getPathwayDetail,
  getPathwayTargets,
  getPathwayCompounds,
  getPathwayHerbs,
  getPathwayStatistics,
  getPathwayGraph
} from '@/api/medicine'
import SigmaGraph from '@/components/SigmaGraph.vue'
import AnchorNavigation from '@/components/AnchorNavigation.vue'

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

// 通路ID
const pathwayId = ref(route.params.id)

// 数据状态
const loading = ref(true)
const pathway = ref(null)
const statistics = ref({})

const anchorSections = computed(() => {
  if (!pathway.value) return []

  return [
    { id: 'pathway-overview', labelKey: 'common.anchorOverview' },
    { id: 'pathway-stats', labelKey: 'medicine.pathway.statistics' },
    { id: 'pathway-related', labelKey: 'medicine.pathway.relatedData' }
  ]
})

// Tabs
const activeTab = ref('targets')

// 关联靶标/基因
const targets = ref([])
const targetsLoading = ref(false)
const targetsKeyword = ref('')
const targetsPagination = ref({ page: 1, pageSize: 10, total: 0 })

// 影响此通路的化合物
const compounds = ref([])
const compoundsLoading = ref(false)
const compoundsKeyword = ref('')
const compoundsPagination = ref({ page: 1, pageSize: 10, total: 0 })

// 影响此通路的中药
const herbs = ref([])
const herbsLoading = ref(false)
const herbsKeyword = ref('')
const herbsPagination = ref({ page: 1, pageSize: 10, total: 0 })

// 知识图谱
const graphData = ref({ nodes: [], edges: [] })
const graphLoading = ref(false)

// 返回
const goBack = () => {
  router.back()
}

// 跳转到基因详情
const goToGeneDetail = (geneId) => {
  router.push(`/gene/${geneId}`)
}

// 跳转到化合物详情
const goToCompoundDetail = (inchikey) => {
  router.push(`/compound/${inchikey}`)
}

// 跳转到中药详情
const goToHerbDetail = (herbId) => {
  router.push(`/herb/${herbId}`)
}

// 加载通路基本信息
const loadPathwayDetail = async () => {
  loading.value = true
  try {
    const response = await getPathwayDetail(pathwayId.value)
    if (response.code === 200) {
      pathway.value = response.data
    } else {
      ElMessage.error(response.msg || t('common.loadFailed'))
    }
  } catch (error) {
    console.error('加载通路详情失败:', error)
    ElMessage.error(t('common.loadFailed'))
  } finally {
    loading.value = false
  }
}

// 加载统计信息
const loadStatistics = async () => {
  try {
    const response = await getPathwayStatistics(pathwayId.value)
    if (response.code === 200) {
      statistics.value = response.data
    }
  } catch (error) {
    console.error('加载统计信息失败:', error)
  }
}

// 加载关联靶标/基因
const loadTargets = async () => {
  targetsLoading.value = true
  try {
    const response = await getPathwayTargets(pathwayId.value, {
      page: targetsPagination.value.page,
      pageSize: targetsPagination.value.pageSize,
      keyword: targetsKeyword.value
    })
    if (response.code === 200) {
      targets.value = response.rows || []
      targetsPagination.value.total = response.total || 0
    } else {
      ElMessage.warning(response.msg || t('common.loadFailed'))
    }
  } catch (error) {
    console.error('加载关联靶标失败:', error)
    ElMessage.error(t('common.loadFailed'))
  } finally {
    targetsLoading.value = false
  }
}

// 加载影响此通路的化合物
const loadCompounds = async () => {
  compoundsLoading.value = true
  try {
    const response = await getPathwayCompounds(pathwayId.value, {
      page: compoundsPagination.value.page,
      pageSize: compoundsPagination.value.pageSize,
      keyword: compoundsKeyword.value
    })
    if (response.code === 200) {
      compounds.value = response.rows || []
      compoundsPagination.value.total = response.total || 0
    } else {
      ElMessage.warning(response.msg || t('common.loadFailed'))
    }
  } catch (error) {
    console.error('加载化合物失败:', error)
    ElMessage.error(t('common.loadFailed'))
  } finally {
    compoundsLoading.value = false
  }
}

// 加载影响此通路的中药
const loadHerbs = async () => {
  herbsLoading.value = true
  try {
    const response = await getPathwayHerbs(pathwayId.value, {
      page: herbsPagination.value.page,
      pageSize: herbsPagination.value.pageSize,
      keyword: herbsKeyword.value
    })
    if (response.code === 200) {
      herbs.value = response.rows || []
      herbsPagination.value.total = response.total || 0
    } else {
      ElMessage.warning(response.msg || t('common.loadFailed'))
    }
  } catch (error) {
    console.error('加载中药失败:', error)
    ElMessage.error(t('common.loadFailed'))
  } finally {
    herbsLoading.value = false
  }
}

// 加载知识图谱数据
const loadGraphData = async () => {
  graphLoading.value = true
  try {
    const response = await getPathwayGraph(pathwayId.value)
    if (response.code === 200) {
      graphData.value = response.data
    } else {
      ElMessage.warning(response.msg || t('common.loadFailed'))
    }
  } catch (error) {
    console.error('加载知识图谱失败:', error)
    ElMessage.error(t('common.loadFailed'))
  } finally {
    graphLoading.value = false
  }
}

// Tab 切换
const handleTabClick = (tab) => {
  const tabName = tab.props.name
  if (tabName === 'targets' && targets.value.length === 0) {
    loadTargets()
  } else if (tabName === 'compounds' && compounds.value.length === 0) {
    loadCompounds()
  } else if (tabName === 'herbs' && herbs.value.length === 0) {
    loadHerbs()
  } else if (tabName === 'graph' && graphData.value.nodes.length === 0) {
    loadGraphData()
  }
}

// 分页变化
const handleTargetsPageChange = (page) => {
  targetsPagination.value.page = page
  loadTargets()
}

const handleCompoundsPageChange = (page) => {
  compoundsPagination.value.page = page
  loadCompounds()
}

const handleHerbsPageChange = (page) => {
  herbsPagination.value.page = page
  loadHerbs()
}

// 初始化
onMounted(() => {
  loadPathwayDetail()
  loadStatistics()
  loadTargets()
})
</script>

<style scoped>
.pathway-detail-page {
  min-height: 100vh;
  background: var(--theme-hero);
  padding: 40px 20px;
}

.container {
  max-width: 1200px;
  margin: 0 auto;
}

.back-button-wrapper {
  margin-bottom: 20px;
}

.back-button {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background: var(--theme-glass);
  border: none;
  border-radius: 8px;
  color: var(--theme-primary);
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.back-button:hover {
  background: var(--el-bg-color);
  transform: translateX(-5px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.card {
  background: var(--el-bg-color);
  border-radius: 12px;
  padding: 30px;
  margin-bottom: 24px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
}

/* 基本信息 */
.detail-header {
  display: flex;
  gap: 24px;
  align-items: flex-start;
}

.header-icon {
  width: 80px;
  height: 80px;
  background: var(--theme-gradient);
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.header-icon .el-icon {
  font-size: 40px;
  color: white;
}

.header-content {
  flex: 1;
}

.pathway-name {
  font-size: 28px;
  font-weight: 700;
  color: var(--theme-primary);
  margin-bottom: 16px;
}

.pathway-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 24px;
  margin-bottom: 16px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--el-text-color-regular);
  font-size: 14px;
}

.meta-item .el-icon {
  color: var(--theme-primary);
}

.meta-item strong {
  color: var(--el-text-color-primary);
}

.external-links {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-top: 16px;
}

.external-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  background: var(--el-fill-color-light);
  border-radius: 6px;
  color: var(--theme-primary);
  text-decoration: none;
  font-size: 14px;
  font-weight: 500;
  transition: all 0.3s;
}

.external-link:hover {
  background: var(--theme-solid);
  color: white;
}

/* 统计信息 */
.statistics-card h2 {
  font-size: 20px;
  color: var(--el-text-color-primary);
  margin-bottom: 20px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: linear-gradient(135deg, rgba(var(--theme-rgb), .08) 0%, rgba(var(--theme-rgb), .13) 100%);
  border-radius: 10px;
}

.stat-icon {
  width: 50px;
  height: 50px;
  background: var(--theme-gradient);
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-icon .el-icon {
  font-size: 24px;
  color: white;
}

.stat-value {
  font-size: 28px;
  font-weight: 700;
  color: var(--theme-primary);
  line-height: 1;
  margin-bottom: 4px;
}

.stat-label {
  font-size: 14px;
  color: var(--el-text-color-regular);
}

/* Tabs */
.tabs-card {
  padding: 20px;
}

.tab-content {
  padding: 20px 0;
}

/* 搜索栏 */
.search-bar-inline {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}

.search-bar-inline .el-input {
  flex: 1;
}

/* 表格 */
.related-table-wrapper {
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  overflow: hidden;
}

.related-table {
  width: 100%;
  border-collapse: collapse;
}

.related-table thead {
  background: var(--el-fill-color-light);
}

.related-table th {
  padding: 14px 16px;
  text-align: left;
  font-weight: 600;
  color: var(--el-text-color-primary);
  font-size: 14px;
  border-bottom: 2px solid var(--el-border-color-light);
}

.related-table tbody tr {
  transition: all 0.3s;
  cursor: pointer;
}

.related-table tbody tr:hover {
  background: var(--el-fill-color-light);
}

.related-table td {
  padding: 14px 16px;
  border-bottom: 1px solid var(--el-border-color-lighter);
  font-size: 14px;
  color: var(--el-text-color-regular);
}

.id-cell {
  color: var(--theme-primary);
  font-weight: 500;
}

.symbol-cell strong,
.name-cell strong {
  color: var(--el-text-color-primary);
}

.description-cell {
  max-width: 300px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.count-badge {
  display: inline-block;
  padding: 4px 12px;
  background: var(--theme-soft);
  color: var(--theme-primary);
  border-radius: 12px;
  font-size: 13px;
  font-weight: 600;
}

/* 分页 */
.pagination-wrapper {
  padding: 20px;
  display: flex;
  justify-content: center;
  background: var(--el-fill-color-lighter);
}

/* 加载和空状态 */
.loading-container,
.loading-state,
.empty-state,
.error-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 20px;
  color: var(--theme-muted);
}

.loading-icon,
.empty-icon,
.error-icon {
  font-size: 48px;
  margin-bottom: 16px;
}

.loading-icon {
  animation: rotate 1.5s linear infinite;
  color: var(--theme-primary);
}

@keyframes rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.error-icon {
  color: #f56c6c;
}

/* 图谱容器 */
.graph-container {
  border: 1px solid var(--el-border-color-light);
  border-radius: 8px;
  overflow: hidden;
  background: var(--el-fill-color-lighter);
}

/* 响应式 */
@media (max-width: 768px) {
  .detail-header {
    flex-direction: column;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }

  .search-bar-inline {
    flex-direction: column;
  }

  .related-table {
    font-size: 12px;
  }

  .related-table th,
  .related-table td {
    padding: 10px 8px;
  }
  
  .external-links {
    flex-direction: column;
  }
}
</style>

