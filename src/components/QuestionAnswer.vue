<template>
  <div class="qa-container" :class="{ 'research-workspace': isResearch }">
    <div v-if="!researchOnly" class="qa-header">
      <h2>
        <el-icon class="header-icon"><ChatDotRound /></el-icon>
        {{ $t('home.features.aiTitle') }}
      </h2>
      <div class="mode-selector">
        <button 
          class="mode-btn" 
          :class="{ active: mode === 'academic' }"
          @click="mode = 'academic'"
        >
          <el-icon><Reading /></el-icon>
          {{$t('model.academicMode')}}
        </button>
        <button 
          class="mode-btn" 
          :class="{ active: mode === 'general' }"
          @click="mode = 'general'"
        >
          <el-icon><ChatLineRound /></el-icon>
          {{$t('model.generalMode')}}
        </button>
      </div>
    </div>

    <div class="qa-workspace">
      <aside class="history-panel" :class="{ 'history-open': mobileHistoryOpen }">
        <div class="history-header">
          <h3>{{ $t('research.history') }}</h3>
          <button type="button" class="mobile-history-toggle" :aria-expanded="mobileHistoryOpen"
                  aria-controls="qa-history-content" @click="mobileHistoryOpen = !mobileHistoryOpen">
            {{ $t('research.history') }}
            <el-icon aria-hidden="true"><ArrowUp v-if="mobileHistoryOpen" /><ArrowDown v-else /></el-icon>
          </button>
          <button
            type="button"
            class="history-new-btn"
            :disabled="isResearch ? researchOpening : conversationLoading || isLoading"
            @click="isResearch ? research.start() : startNewConversation(mode)"
          >
            <el-icon><Plus /></el-icon>
            {{ $t('research.newConversation') }}
          </button>
        </div>
        <label v-if="isResearch" class="history-search">
          <el-icon aria-hidden="true"><Search /></el-icon>
          <input v-model="researchSearch" type="search" :placeholder="$t('research.searchHistory')"
                 :aria-label="$t('research.searchHistory')" />
          <button v-if="researchSearch" type="button" :aria-label="$t('research.clearSearch')"
                  @click="researchSearch = ''"><el-icon><Close /></el-icon></button>
        </label>
        <div id="qa-history-content">
          <div v-if="isResearch ? researchListing && !researchHistory.length : conversationLoading"
               class="history-state">加载中...</div>
          <div v-else-if="currentConversations.length === 0" class="history-state">{{ $t('research.emptyHistory') }}</div>
          <div v-else-if="isResearch && !filteredResearchHistory.length" class="history-state">{{ $t('research.noSearchResults') }}</div>
          <div v-else class="history-list">
            <div
              v-for="conversation in (isResearch ? filteredResearchHistory : currentConversations)"
              :key="conversation.id"
              class="history-item"
              :class="{ active: conversation.id === currentSessionId }"
              tabindex="0"
              @click="isResearch ? openResearchConversation(conversation) : selectConversation(conversation)"
              @keyup.enter="isResearch ? openResearchConversation(conversation) : selectConversation(conversation)"
            >
              <div class="history-item-main">
                <div
                  v-if="renamingConversationId === conversation.id"
                  class="history-rename"
                  @click.stop
                >
                  <input
                    v-model="renamingTitle"
                    class="history-rename-input"
                    maxlength="80"
                    @keyup.enter.stop="submitRenameConversation(conversation)"
                    @keyup.esc.stop="cancelRenameConversation"
                  />
                  <button
                    type="button"
                    class="history-icon-btn"
                    title="保存"
                    :disabled="isRenamingConversation"
                    @click.stop="submitRenameConversation(conversation)"
                  >
                    <el-icon><Check /></el-icon>
                  </button>
                  <button
                    type="button"
                    class="history-icon-btn"
                    title="取消"
                    :disabled="isRenamingConversation"
                    @click.stop="cancelRenameConversation"
                  >
                    <el-icon><Close /></el-icon>
                  </button>
                </div>
                <template v-else>
                  <span class="history-title">{{ conversation.title || '新对话' }}</span>
                  <span class="history-meta">
                    {{ formatConversationTime(conversation.updatedAt) }}<template v-if="!isResearch">
                      · {{ conversation.messageCount || 0 }} 条
                    </template>
                  </span>
                </template>
              </div>
              <div v-if="!isResearch && renamingConversationId !== conversation.id" class="history-actions">
                <button
                  type="button"
                  class="history-icon-btn"
                  title="重命名"
                  :disabled="isLoading"
                  @click.stop="startRenameConversation(conversation)"
                >
                  <el-icon><Edit /></el-icon>
                </button>
                <button
                  type="button"
                  class="history-icon-btn history-delete-btn"
                  title="删除"
                  :disabled="isLoading"
                  @click.stop="removeConversation(conversation)"
                >
                  <el-icon><Delete /></el-icon>
                </button>
              </div>
            </div>
            <button
              v-if="hasMoreConversations"
              type="button"
              class="history-more-btn"
              :disabled="isResearch ? researchListing : conversationLoadingMore"
              @click="isResearch ? research.loadMore() : loadMoreConversations()"
            >
              {{ (isResearch ? researchListing : conversationLoadingMore) ? '加载中...' : '加载更多' }}
            </button>
          </div>
        </div>
      </aside>

      <section class="qa-main" @dragenter.prevent="onResearchDragEnter" @dragover.prevent @dragleave="onResearchDragLeave" @drop.prevent="onResearchDrop">
        <div v-if="!isResearch" class="mode-description">
          <p v-if="mode === 'academic'">
            <strong> {{$t('model.academicMode')}}:</strong>{{ $t('model.academicModeDesc') }}
          </p>
          <p v-else>
            <strong>{{$t('model.generalMode')}}:</strong>{{ $t('model.generalModeDesc') }}
          </p>
        </div>

        <div v-if="currentError" class="error-banner" role="alert">
          <el-icon><WarningFilled /></el-icon>
          <span>{{ currentError }}</span>
          <button v-if="isResearch && researchAgentsError" type="button" class="research-retry"
                  :disabled="researchAgentsLoading" @click="research.refreshAgents()">
            {{ researchAgentsLoading ? $t('research.retrying') : $t('research.retry') }}
          </button>
          <button v-else-if="isResearch && researchError && currentInput.trim()" type="button" class="research-retry"
                  :disabled="researchOpening" @click="research.send()">
            {{ $t('research.retry') }}
          </button>
        </div>

    <div class="chat-area">
      <div class="messages" ref="messagesWrapper" :aria-busy="currentOpening" :class="{ switching: currentOpening }">
        <button v-if="isResearch && researchOlder" type="button" class="history-more-btn"
                :disabled="researchLoadingOlder" @click="research.loadOlder()">
          {{ $t('research.olderMessages') }}
        </button>
        <div v-if="!currentOpening && currentMessages.length === 0 && !researchSubmitting" class="welcome-message">
          <h3>
            <el-icon v-if="mode === 'academic'"><UserFilled /></el-icon>
            <el-icon v-else><ChatDotSquare /></el-icon>
            {{ $t(isResearch ? 'research.welcome' : mode === 'academic' ? 'model.welcome' : 'model.generalWelcome') }}
          </h3>
          <p>{{ $t(isResearch ? 'research.welcomeHint' : 'model.placeholder') }}</p>
          <div v-if="isResearch" class="research-prompts" :aria-label="$t('research.suggestions')">
            <button v-for="prompt in researchPrompts" :key="prompt.text" type="button"
                    :disabled="researchOpening" @click="currentInput = prompt.text">
              <span>{{ prompt.label }}</span><strong>{{ prompt.text }}</strong>
            </button>
          </div>
        </div>
        <div 
          v-for="(message, index) in currentMessages" 
          :key="message.id || message.streamId || index"
          class="message"
          :class="[message.type, { pending: message.pending, error: message.isError }]"
        >
          <div class="message-avatar">
            <el-icon v-if="message.type === 'user'"><User /></el-icon>
            <img v-else class="assistant-avatar-img" :src="aiAvatarUrl" alt="" aria-hidden="true">
          </div>
          <div class="message-content" :class="{ 'has-graph': message.graph?.nodes?.length }">
            <ResearchRunStatus v-if="message.run"
                               :run="message.run" :created-at="message.createdAt" :streaming="message.id === researchStreamingId"
                               :cancelable="message.run.state === 'submitting' || message.run.state === 'queued' || message.run.state === 'in_progress' || message.run.state === 'waiting_approval'"
                               @cancel="message.queueId ? research.cancelQueued(message.queueId) : research.cancelCurrent(message.run.id)" />
            <div v-if="message.thinking" class="thinking-block">
              <div class="thinking-header" @click="message.showThinking = !message.showThinking">
                <span class="thinking-dot"></span>
                <span class="thinking-title">{{ $t('qa.thinkingProcess') }}</span>
                <span class="thinking-toggle">{{ message.showThinking ? $t('qa.collapse') : $t('qa.expand') }}</span>
              </div>
              <div v-if="message.showThinking" class="thinking-text">
                {{ message.thinking }}
              </div>
            </div>
            <div class="message-text">
              <div class="rendered-answer" :class="{ 'is-streaming': message.id && message.id === researchStreamingId }" v-html="message.id && message.id === researchStreamingId
                ? researchStreamingHtml : message.html ?? renderRichMessage(message.text)"></div>
              <ul v-if="message.attachments?.length" class="research-attachment-list">
                <li v-for="file in message.attachments" :key="file.position">
                  <el-icon><Paperclip /></el-icon>{{ file.name }}
                </li>
              </ul>
              <div v-if="message.artifacts?.length && message.id !== researchStreamingId" class="research-artifacts">
                <button v-for="(file, index) in message.artifacts" :key="index" type="button"
                        class="research-artifact" :aria-label="$t('research.downloadArtifact', { name: file.name })"
                        @click="downloadResearchArtifact(message.run.id, file)">
                  <el-icon class="research-file-icon"><Document /></el-icon>
                  <span>{{ file.name }}</span>
                  <el-icon class="research-download-icon"><Download /></el-icon>
                </button>
              </div>
              <AiAnswerGraph v-if="message.graph?.nodes?.length" :graph="message.graph" />
              <div v-if="mode === 'academic' && message.csvExportId && !expiredCsvExportIds.has(message.csvExportId)"
                   class="result-actions">
                <button type="button" class="download-btn" :disabled="Boolean(downloadingCsvId)"
                        @click="downloadCsv(message.csvExportId)">
                  {{ downloadingCsvId === message.csvExportId ? $t('model.generating') : $t('qa.downloadFull') }}
                </button>
              </div>
            </div>
            <div v-if="!message.run" class="message-time">
              {{ message.time }}
            </div>
          </div>
        </div>
      </div>
      <div v-if="isResearch && researchFiles.length" class="research-files">
        <span v-for="(file, index) in researchFiles" :key="index" class="research-file">
          <el-icon><Paperclip /></el-icon>
          <span :title="file.name">{{ file.name }}</span>
          <button type="button" :aria-label="$t('research.removeFile', { name: file.name })"
                  :disabled="researchSubmitting" @click="removeResearchFile(index)">
            <el-icon><Close /></el-icon>
          </button>
        </span>
      </div>
      <div class="input-area" :class="{ 'research-input-area': isResearch }">
        <div v-if="isResearch && researchDragging" class="research-drop-overlay" aria-hidden="true">
          <el-icon><Paperclip /></el-icon><strong>{{ $t('research.dropFiles') }}</strong>
        </div>
        <textarea v-if="isResearch" v-model="currentInput" maxlength="60000" rows="3"
                  :placeholder="researchComposerPlaceholder" :aria-label="researchComposerPlaceholder"
                  :disabled="currentOpening"
                  @keydown.enter.exact.prevent="submitCurrent" class="qa-input research-composer" />
        <input 
          v-if="!isResearch" v-model="currentInput"
          type="text" 
          :placeholder="$t('model.placeholder')"
          @keyup.enter="submitCurrent"
          class="qa-input"
          />
        <div v-if="isResearch" class="research-controls">
          <input ref="researchFileInput" type="file" multiple hidden @change="addResearchFiles">
          <button type="button" class="research-upload" :title="$t('research.fileLimit')"
                  :disabled="researchOpening || researchFiles.length >= 8"
                  @click="researchFileInput?.click()">
            <el-icon><Paperclip /></el-icon>{{ $t('research.addFile') }}
            <span class="research-file-count">{{ researchFiles.length }}/8</span>
          </button>
          <span class="research-composer-hint">{{ $t('research.composerHint') }}</span>
        </div>
        <button type="button" @click="submitCurrent" class="send-btn"
                :disabled="!currentInput.trim() || currentOpening || (isResearch
                  ? !researchAgentAvailable || researchOpening : isLoading)">
          <el-icon><Promotion /></el-icon>
          {{$t('model.send')}}
        </button>
        <span v-if="isResearch" class="research-input-count">{{ currentInput.length.toLocaleString(locale) }} / 60,000</span>
        <div v-if="isResearch && researchSubmitting && researchFiles.length" class="research-upload-progress" role="progressbar"
             :aria-valuenow="researchUploadProgress || 0" aria-valuemin="0" aria-valuemax="100">
          <span :style="{ width: (researchUploadProgress || 0) + '%' }"></span>
          <small>{{ $t('research.uploading', { percent: researchUploadProgress || 0 }) }}</small>
        </div>
      </div>
    </div>

    <div v-if="!isResearch" class="quick-questions">
      <h4>
        <el-icon><Opportunity /></el-icon>
        {{$t('model.quickQuestions')}}
      </h4>
      <div class="question-tags">
        <button 
          v-for="(question, index) in quickQuestions" 
          :key="index"
          class="question-tag"
          @click="inputText = question"
        >
          {{ question }}
        </button>
      </div>
    </div>

      </section>
    </div>
  </div>
</template>

<script setup>
import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'
import { defineAsyncComponent, ref, computed, reactive, nextTick, watch, onMounted, onBeforeUnmount } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useI18n } from 'vue-i18n'
import aiAvatarUrl from '@/assets/icon/ai-avatar.png'
const AiAnswerGraph = defineAsyncComponent(() => import('./AiAnswerGraph.vue'))
import ResearchRunStatus from './ResearchRunStatus.vue'
import { extractResearchTextFiles } from '@/utils/researchTextFiles'
import { useResearchChat } from '@/composables/useResearchChat'
import { getHerbsList, getPrescriptionsList, getSymptomsList, getSyndromesList, getCompoundsList,
  getPrescriptionCoreHerbs, getPrescriptionSyndromes, getPrescriptionSymptoms, getHerbCompounds } from '@/api/medicine'
import {
  chatWithLlm,
  chatWithLlmStream,
  aichatWithLlm,
  aichatWithLlmStream,
  downloadAiExport,
  listAiConversations,
  createAiConversation,
  getAiConversationMessages,
  updateAiConversation,
  deleteAiConversation
} from '@/api/llm'
import { ChatDotRound, Reading, ChatLineRound, UserFilled, ChatDotSquare, User, Promotion, Opportunity, WarningFilled, Plus, Delete, Edit, Check, Close, Document, Download, Paperclip } from '@element-plus/icons-vue'
import { ArrowDown, ArrowUp, Search } from '@element-plus/icons-vue'

const props = defineProps({
  researchOnly: Boolean,
  agentId: { type: String, default: '' }
})
const researchOnly = computed(() => props.researchOnly)
const { t, locale } = useI18n()
const mobileHistoryOpen = ref(false)

const mode = ref(props.researchOnly ? 'research' : 'academic')
const isResearch = computed(() => mode.value === 'research')
const CONVERSATION_PAGE_SIZE = 30
const inputText = ref('')
const generalSessionId = ref(`general-${Date.now()}`)
const academicSessionId = ref(`academic-${Date.now()}`)
const chatHistory = reactive({
  academic: [],
  general: []
})
const conversations = reactive({
  academic: [],
  general: []
})
const conversationsLoaded = reactive({
  academic: false,
  general: false
})
const conversationPage = reactive({
  academic: 1,
  general: 1
})
const conversationTotals = reactive({
  academic: 0,
  general: 0
})
const currentConversationTotal = computed(() => conversationTotals[mode.value] || 0)
const STREAM_RENDER_INTERVAL_MS = 35
const STREAM_MIN_CHARS_PER_TICK = 2
const STREAM_MAX_CHARS_PER_TICK = 48
const isLoading = ref(false)
const conversationLoading = ref(false)
const conversationLoadingMore = ref(false)
const openingConversations = reactive({ academic: '', general: '' })
const isConversationOpening = computed(() => Boolean(openingConversations[mode.value]))
const renamingConversationId = ref('')
const renamingTitle = ref('')
const isRenamingConversation = ref(false)
const errorMessage = ref('')
const messagesWrapper = ref(null)
const downloadingCsvId = ref('')
const expiredCsvExportIds = reactive(new Set())
let streamScrollTimer = null
let activeChatRequest = null

const research = useResearchChat(isResearch, t, (force) => {
  const container = messagesWrapper.value
  if (container && (force || container.scrollHeight - container.scrollTop - container.clientHeight < 80)) {
    scrollMessagesToBottom()
  }
}, { restoreSelection: true })
const {
  agents: researchAgents, agent: researchAgent, id: researchId, history: researchHistory,
  agentsLoading: researchAgentsLoading, agentsError: researchAgentsError, agentAvailable: researchAgentAvailable,
  turns: researchTurns, files: researchFiles, input: researchInput, error: researchError,
  listing: researchListing, opening: researchOpening, submitting: researchSubmitting, uploadProgress: researchUploadProgress,
  queue: researchQueue, queueBusy: researchQueueBusy, busy: researchBusy,
  hasMore: researchHasMore, older: researchOlder, loadingOlder: researchLoadingOlder,
  visibleReply: researchVisibleReply, catchingUp: researchCatchingUp, latestRun: researchLatestRun
} = research
const researchFileInput = ref(null)
const researchDragging = ref(false)
const researchExamples = ref({ herb: '', formula: '', syndrome: '', symptom: '', compound: '', evidence: 'exploration' })
let researchDragDepth = 0
watch(() => props.agentId, (id) => { if (id) research.start(id, { clearSelection: false }) }, { immediate: true })
const currentResearchAgentName = computed(() => researchAgents.value.find((item) => item.id === researchAgent.value)?.name || '')
const researchSearch = ref('')
const filteredResearchHistory = computed(() => {
  const query = researchSearch.value.trim().toLocaleLowerCase(locale.value)
  return researchHistory.value
    .filter((item) => !researchAgent.value || item.agent === researchAgent.value)
    .filter((item) => !query || String(item.title || '').toLocaleLowerCase(locale.value).includes(query))
})
const researchPrompts = computed(() => {
  const sample = researchExamples.value
  const choose = (label, text) => ({ label: t(label), text })
  if (researchAgent.value.includes('clinical-translation')) return [
    choose('agent.promptClinicalLabel', sample.syndrome
      ? t('agent.promptClinical1', { first: sample.formula, second: sample.syndrome })
      : t('agent.promptClinicalNoSyndrome', { first: sample.formula || t('agent.sampleFormula') })),
    choose('agent.promptClinicalLabel', sample.symptom
      ? t('agent.promptClinical2', { first: sample.formula, second: sample.symptom })
      : t('agent.promptClinicalNoSymptom', { first: sample.formula || t('agent.sampleFormula') })),
    choose('agent.promptClinicalLabel', t('agent.promptClinical3', { first: sample.formula || t('agent.sampleFormula'), second: sample.herb || t('agent.sampleHerb') }))
  ]
  if (researchAgent.value.includes('tcm-formulas')) return [
    choose('agent.promptFormulaLabel', t('agent.promptFormula1', { first: sample.formula || t('agent.sampleFormula'), second: sample.herb || t('agent.sampleHerb') })),
    choose('agent.promptFormulaLabel', sample.syndrome
      ? t('agent.promptFormula2', { first: sample.formula, second: sample.syndrome })
      : t('agent.promptFormulaNoSyndrome', { first: sample.formula || t('agent.sampleFormula') })),
    choose('agent.promptFormulaLabel', t('agent.promptFormula3', { first: sample.formula || t('agent.sampleFormula'), second: sample.herb || t('agent.sampleHerb') }))
  ]
  return [
    choose('agent.promptResearchLabel', t('agent.promptResearch1', { first: sample.herb || t('agent.sampleHerb'), second: sample.compound || t('agent.sampleCompound') })),
    choose('agent.promptResearchLabel', sample.compound
      ? t('agent.promptResearch2', { first: sample.herb || t('agent.sampleHerb'), second: sample.compound })
      : t('agent.promptResearchNoCompound', { first: sample.herb || t('agent.sampleHerb') })),
    choose('agent.promptResearchLabel', t('agent.promptResearch3', { first: sample.formula || t('agent.sampleFormula'), second: sample.herb || t('agent.sampleHerb') }))
  ]
})
const researchExampleRequest = async (method) => {
  const response = await method({ page: 1, pageSize: 8 })
  return response?.code === 200 && Array.isArray(response.rows) ? response.rows : []
}
watch(() => props.agentId, async (id) => {
  if (!id) return
  const named = async (method, keyword, fields) => {
    const rows = await researchExampleRequest((params) => method({ ...params, keyword }))
    return rows.find((row) => fields.some((field) => row?.[field]?.includes(keyword))) || rows[0] || null
  }
  const nameOf = (row, fields) => fields.map((field) => row?.[field]?.trim()).find(Boolean) || ''
  const [formula, herb] = await Promise.all([
    named(getPrescriptionsList, '四君子汤', ['nameZh']),
    named(getHerbsList, '人参', ['herbNameZh'])
  ])
  if (props.agentId !== id) return
  const formulaId = formula?.tcmPrescriptionId
  const herbId = herb?.tcmHerbId
  const [herbRows, syndromeRows, compoundRows, symptomRows] = await Promise.all([
    formulaId ? researchExampleRequest((params) => getPrescriptionCoreHerbs(formulaId, params)) : [],
    formulaId ? researchExampleRequest((params) => getPrescriptionSyndromes(formulaId, params)) : [],
    herbId ? researchExampleRequest((params) => getHerbCompounds(herbId, params)) : [],
    formulaId ? researchExampleRequest((params) => getPrescriptionSymptoms(formulaId, params)) : []
  ])
  if (props.agentId !== id) return
  const linkedHerb = herbRows[0]
  const linkedSyndrome = syndromeRows[0]
  const linkedCompound = compoundRows.find((row) => row.compoundName)
  researchExamples.value = {
    formula: nameOf(formula, ['nameZh']),
    herb: nameOf(linkedHerb, ['herbNameZh']) || nameOf(herb, ['herbNameZh']),
    syndrome: nameOf(linkedSyndrome, ['syndromeNameZh']),
    symptom: nameOf(symptomRows[0], ['symptomNameZh']),
    compound: nameOf(linkedCompound, ['compoundName']),
    evidence: linkedHerb && linkedSyndrome && linkedCompound ? 'linked' : 'partial'
  }
}, { immediate: true })
const currentInput = computed({
  get: () => isResearch.value ? researchInput.value : inputText.value,
  set: (value) => {
    if (isResearch.value) researchInput.value = value
    else inputText.value = value
  }
})
const researchComposerPlaceholder = computed(() => researchAgent.value.includes('clinical-translation')
  ? t('agent.composerClinical')
  : researchAgent.value.includes('tcm-formulas') ? t('agent.composerFormula') : t('agent.composerResearch'))
const currentOpening = computed(() => isResearch.value ? researchOpening.value : isConversationOpening.value)
const currentError = computed(() => isResearch.value
  ? researchError.value || researchAgentsError.value
  : errorMessage.value)
const researchMessages = computed(() => researchTurns.value.flatMap(({ input, run, attachments, createdAt }) => {
  const reply = run.state === 'completed'
    ? extractResearchTextFiles(run.reply || '')
    : { text: run.reply, files: [] }
  const artifacts = (run.artifacts || []).map((name, index) => ({ name, index }))
  return [
    { id: `${run.id}-user`, type: 'user', html: renderRichMessage(input), attachments, time: displayTime(createdAt) },
    {
      id: run.id,
      type: 'bot',
      html: renderRichMessage(reply.text),
      artifacts: [...artifacts, ...reply.files],
      run,
      createdAt,
      time: displayTime(run.updatedAt)
    }
  ]
}))
const researchStreamingId = computed(() => researchCatchingUp.value ? researchLatestRun.value?.id : undefined)
const researchStreamingHtml = computed(() => renderRichMessage(researchVisibleReply.value))
const currentMessages = computed(() => {
  if (!isResearch.value) return chatHistory[mode.value]
  const queued = researchQueue.value.flatMap((task) => [
    { id: task.id + '-user', type: 'user', html: renderRichMessage(task.text), time: displayTime(task.createdAt), attachments: task.files.map((file, position) => ({ name: file.name, position })) },
    { id: task.id, type: 'bot', text: '', html: '', time: '', queueId: task.id,
      run: { id: task.id, state: task.status, activity: [] }, createdAt: task.createdAt }
  ])
  return [...researchMessages.value, ...queued]
})
const currentConversations = computed(() => isResearch.value ? researchHistory.value : conversations[mode.value])
const currentSessionId = computed(() => isResearch.value ? researchId.value : sessionIdForMode(mode.value))
const hasMoreConversations = computed(() => isResearch.value ? researchHasMore.value
  : currentConversations.value.length < currentConversationTotal.value)

const displayTime = (value) => new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
const openResearchConversation = (conversation) => {
  if (!researchSubmitting.value && conversation.agent === researchAgent.value && conversation.id !== researchId.value) {
    void research.select(conversation.id, researchAgent.value)
  }
}
const addResearchFiles = (event) => {
  research.addFiles(event.target.files)
  event.target.value = ''
}
const onResearchDragEnter = (event) => {
  if (!isResearch.value || researchOpening.value) return
  if (!event.dataTransfer?.types?.includes('Files')) return
  researchDragDepth += 1
  researchDragging.value = true
}
const onResearchDragLeave = (event) => {
  if (!isResearch.value) return
  if (!event.relatedTarget || !event.currentTarget.contains(event.relatedTarget)) {
    researchDragDepth = 0
    researchDragging.value = false
  } else {
    researchDragDepth = Math.max(0, researchDragDepth - 1)
    if (!researchDragDepth) researchDragging.value = false
  }
}
const onResearchDrop = (event) => {
  if (!isResearch.value || researchOpening.value) return
  researchDragDepth = 0
  researchDragging.value = false
  research.addFiles(event.dataTransfer?.files)
}
const removeResearchFile = (index) => {
  researchFiles.value = researchFiles.value.filter((_, position) => position !== index)
}
const submitCurrent = (event) => {
  if (event.isComposing) return
  if (!isResearch.value) return sendMessage()
  if (!currentInput.value.trim() || currentOpening.value) return
  research.send()
  void nextTick(() => scrollMessagesToBottom(true))
}
const downloadResearchArtifact = async (id, { index, name, text }) => {
  try {
    const blob = text == null
      ? (await downloadAiExport(`/ai/research/runs/${id}/artifacts/${index}`)).data
      : new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = name
    link.click()
    requestAnimationFrame(() => URL.revokeObjectURL(url))
  } catch {
    ElMessage.error(t('research.downloadFailed'))
  }
}

watch(mode, async (newMode) => {
  errorMessage.value = ''
  await loadConversations(newMode)
  if (currentMessages.value.length) {
    scrollMessagesToBottom()
  }
})

const formatTime = () =>
  new Date().toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit'
  })

const formatConversationTime = (value) => {
  if (!value) return '刚刚'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '刚刚'
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const sessionIdForMode = (targetMode) =>
  targetMode === 'academic' ? academicSessionId.value : generalSessionId.value

const setSessionIdForMode = (targetMode, sessionId) => {
  if (targetMode === 'academic') {
    academicSessionId.value = sessionId
  } else {
    generalSessionId.value = sessionId
  }
}

const setMessagesForMode = (targetMode, messages = []) => {
  chatHistory[targetMode].splice(0, chatHistory[targetMode].length, ...messages)
}

const messageTime = (createdAt) => {
  if (!createdAt) return formatTime()
  const date = new Date(createdAt)
  if (Number.isNaN(date.getTime())) return formatTime()
  return date.toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

const conversationMessageToChat = (message) => ({
  id: message.id,
  type: message.role === 'user' ? 'user' : 'bot',
  text: message.content || '',
  time: messageTime(message.createdAt),
  thinking: '',
  showThinking: false,
  graph: message.graph,
  csvExportId: message.csvExportId || ''
})

const exportIdFromUrl = (url = '') => {
  if (!url) return ''
  const normalized = String(url).split('?')[0]
  const index = normalized.lastIndexOf('/')
  return index >= 0 ? normalized.slice(index + 1) : normalized
}

const loadConversationMessages = async (conversationId, targetMode = mode.value) => {
  if (!conversationId) return
  openingConversations[targetMode] = conversationId
  setMessagesForMode(targetMode, [])
  try {
    const response = await getAiConversationMessages(conversationId, { limit: 100 })
    if (sessionIdForMode(targetMode) !== conversationId) return
    if (response.code !== 200 || !response.data) {
      throw new Error(t('model.generalModeErrorFallback'))
    }
    const messages = (response.data.messages || []).map(conversationMessageToChat)
    setMessagesForMode(targetMode, messages)
    if (targetMode === mode.value) scrollMessagesToBottom()
  } catch (error) {
    if (sessionIdForMode(targetMode) !== conversationId) return
    setMessagesForMode(targetMode, [])
    ElMessage.error('历史消息加载失败')
  } finally {
    if (openingConversations[targetMode] === conversationId) openingConversations[targetMode] = ''
  }
}

const selectConversation = async (conversation, targetMode = mode.value) => {
  if (!conversation?.id || isLoading.value || openingConversations[targetMode] === conversation.id) return
  cancelRenameConversation()
  if (conversation.id === sessionIdForMode(targetMode) && chatHistory[targetMode].length) {
    scrollMessagesToBottom()
    return
  }
  setSessionIdForMode(targetMode, conversation.id)
  await loadConversationMessages(conversation.id, targetMode)
}

const mergeConversations = (targetMode, items = []) => {
  const list = conversations[targetMode]
  const seen = new Set(list.map((item) => item.id))
  items.forEach((item) => {
    if (!seen.has(item.id)) {
      list.push(item)
      seen.add(item.id)
    }
  })
}

const isReusableEmptyConversation = (conversation) => {
  if (!conversation) return false
  const title = (conversation.title || '').trim()
  return Number(conversation.messageCount || 0) === 0
    && !conversation.lastMessageAt
    && (!title || title === '新对话' || title === '新会话')
}

const findReusableEmptyConversation = (targetMode) => {
  const activeId = sessionIdForMode(targetMode)
  const list = conversations[targetMode]
  const activeConversation = list.find((item) => item.id === activeId)
  if (isReusableEmptyConversation(activeConversation)) {
    return activeConversation
  }
  return list.find(isReusableEmptyConversation)
}

const loadConversations = async (targetMode = mode.value, selectLatest = false, append = false) => {
  if (append && (conversationLoadingMore.value || !hasMoreConversations.value)) return
  if (append) {
    conversationLoadingMore.value = true
  } else {
    conversationLoading.value = true
  }
  const nextPage = append ? conversationPage[targetMode] + 1 : 1
  try {
    const response = await listAiConversations({
      mode: targetMode,
      page: nextPage,
      pageSize: CONVERSATION_PAGE_SIZE
    })
    if (response.code !== 200 || !response.data) {
      throw new Error(t('model.generalModeErrorFallback'))
    }
    const items = response.data.items || []
    if (append) {
      mergeConversations(targetMode, items)
    } else {
      conversations[targetMode].splice(0, conversations[targetMode].length, ...items)
    }
    conversationPage[targetMode] = nextPage
    conversationTotals[targetMode] = Number(response.data.total || 0)
    conversationsLoaded[targetMode] = true

    const activeId = sessionIdForMode(targetMode)
    const activeExists = conversations[targetMode].some((item) => item.id === activeId)
    if (!append && (selectLatest || !activeExists) && items.length > 0 && !chatHistory[targetMode].length) {
      await selectConversation(items[0], targetMode)
    } else if (!append && !items.length && !activeId) {
      setSessionIdForMode(targetMode, `${targetMode}-${Date.now()}`)
      setMessagesForMode(targetMode, [])
    }
  } catch (error) {
    ElMessage.error('历史对话加载失败')
  } finally {
    if (append) {
      conversationLoadingMore.value = false
    } else {
      conversationLoading.value = false
    }
  }
}

const loadMoreConversations = () => {
  loadConversations(mode.value, false, true)
}

const startNewConversation = async (targetMode = mode.value) => {
  if (isLoading.value) return
  cancelRenameConversation()
  if (!chatHistory[targetMode].length) {
    const reusableConversation = findReusableEmptyConversation(targetMode)
    if (reusableConversation) {
      await selectConversation(reusableConversation, targetMode)
      return
    }
  }
  try {
    const response = await createAiConversation({
      mode: targetMode,
      title: '新对话'
    })
    if (response.code !== 200 || !response.data?.id) {
      throw new Error(t('model.generalModeErrorFallback'))
    }
    const conversation = response.data
    conversations[targetMode].unshift(conversation)
    conversationTotals[targetMode] += 1
    setSessionIdForMode(targetMode, conversation.id)
  } catch (error) {
    setSessionIdForMode(targetMode, `${targetMode}-${Date.now()}`)
    ElMessage.warning('已创建本地新对话，发送后会自动保存')
  }
  setMessagesForMode(targetMode, [])
  scrollMessagesToBottom()
}

const startRenameConversation = (conversation) => {
  if (!conversation?.id || isLoading.value) return
  renamingConversationId.value = conversation.id
  renamingTitle.value = conversation.title || '新对话'
}

const cancelRenameConversation = () => {
  renamingConversationId.value = ''
  renamingTitle.value = ''
}

const submitRenameConversation = async (conversation) => {
  if (!conversation?.id || isRenamingConversation.value) return
  const title = renamingTitle.value.trim()
  if (!title) {
    ElMessage.warning('标题不能为空')
    return
  }
  isRenamingConversation.value = true
  try {
    const response = await updateAiConversation(conversation.id, { title })
    if (response.code !== 200 || !response.data) {
      throw new Error(t('model.generalModeErrorFallback'))
    }
    const list = conversations[mode.value]
    const index = list.findIndex((item) => item.id === conversation.id)
    if (index !== -1) {
      list.splice(index, 1, response.data)
    }
    cancelRenameConversation()
    ElMessage.success('已重命名')
  } catch (error) {
    ElMessage.error('重命名失败')
  } finally {
    isRenamingConversation.value = false
  }
}

const removeConversation = async (conversation) => {
  if (!conversation?.id || isLoading.value) return
  try {
    await ElMessageBox.confirm(
      '删除后这条历史对话不会再出现在列表中。',
      '删除历史对话',
      {
        confirmButtonText: '删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
  } catch (error) {
    return
  }
  try {
    await deleteAiConversation(conversation.id)
    const list = conversations[mode.value]
    const index = list.findIndex((item) => item.id === conversation.id)
    if (index !== -1) {
      list.splice(index, 1)
    }
    conversationTotals[mode.value] = Math.max(0, conversationTotals[mode.value] - 1)
    if (renamingConversationId.value === conversation.id) {
      cancelRenameConversation()
    }
    if (currentSessionId.value === conversation.id) {
      if (list.length) {
        await selectConversation(list[0])
      } else {
        setSessionIdForMode(mode.value, `${mode.value}-${Date.now()}`)
        setMessagesForMode(mode.value, [])
      }
    }
    ElMessage.success('已删除历史对话')
  } catch (error) {
    ElMessage.error('删除历史对话失败')
  }
}

const scrollMessagesToBottom = () => {
  nextTick(() => {
    if (messagesWrapper.value) {
      messagesWrapper.value.scrollTop = messagesWrapper.value.scrollHeight
    }
  })
}

const scheduleMessagesScrollToBottom = () => {
  if (streamScrollTimer) return
  streamScrollTimer = window.setTimeout(() => {
    streamScrollTimer = null
    scrollMessagesToBottom()
  }, 50)
}

const quickQuestions = computed(() => {
  if (mode.value === 'academic') {
    return [
      t('model.academic.q1'),
      t('model.academic.q2'),
      t('model.academic.q3'),
      t('model.academic.q4')
    ]
  }
  return [
    t('model.general.q1'),
    t('model.general.q2'),
    t('model.general.q3'),
    t('model.general.q4')
  ]
})

const extractErrorMessage = (error) => {
  // 不显示后端返回的具体错误，只使用前端的通用错误提示
  return t('model.generalModeErrorFallback')
}

const renderMessage = (raw = '') => {
  if (!raw) return ''
  const escapeHtml = (s) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
  const escaped = escapeHtml(raw)
  // 支持 **粗体** 和换行
  return escaped
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br/>')
}

const richMarkdown = new MarkdownIt({ html: false, linkify: true, breaks: true, typographer: true })
richMarkdown.renderer.rules.heading_open = (tokens, index, options, env, self) => {
  tokens[index].attrJoin('class', 'markdown-heading')
  return self.renderToken(tokens, index, options)
}
richMarkdown.renderer.rules.table_open = () => '<div class="markdown-table-wrap"><table class="markdown-table">'
richMarkdown.renderer.rules.table_close = () => '</table></div>'
richMarkdown.renderer.rules.link_open = (tokens, index, options, env, self) => {
  tokens[index].attrSet('target', '_blank')
  tokens[index].attrSet('rel', 'noopener noreferrer')
  tokens[index].attrJoin('class', 'markdown-link')
  return self.renderToken(tokens, index, options)
}
richMarkdown.renderer.rules.fence = (tokens, index) => {
  const token = tokens[index]
  const language = token.info.trim().split(/\s+/)[0]
  const label = language ? '<span class="code-language">' + DOMPurify.sanitize(language) + '</span>' : ''
  return '<div class="markdown-code-block">' + label + '<pre><code>' + richMarkdown.utils.escapeHtml(token.content) + '</code></pre></div>'
}
const renderRichMessage = (raw = '') => raw
  ? DOMPurify.sanitize(richMarkdown.render(String(raw)), { USE_PROFILES: { html: true } })
  : ''

const parseReply = (raw) => {
  if (!raw) return { finalText: '', thinking: '' }
  const thinkingMatch = raw.match(/##\s*Thinking\s*([\s\S]*?)(?=##\s*Final Response|$)/i)
  const finalMatch = raw.match(/##\s*Final Response\s*([\s\S]*)/i)
  const thinking = thinkingMatch?.[1]?.trim() || ''
  const finalText = finalMatch?.[1]?.trim() || raw.trim()
  return { finalText, thinking }
}

const buildGeneralPayload = (text) => {
  return {
    sessionId: generalSessionId.value || `general-${Date.now()}`,
    messages: [
      {
        role: 'user',
        content: text
      }
    ]
  }
}

const buildAcademicPayload = () => {
  return {
    sessionId: academicSessionId.value || `academic-${Date.now()}`,
    messages: chatHistory.academic
      .filter((msg) => (msg.type === 'user' || msg.type === 'bot') && !msg.pending)
      .map((msg) => ({
        role: msg.type === 'user' ? 'user' : 'assistant',
        content: msg.text
      }))
  }
}

const findMessageIndex = (history, message) => {
  if (!message) return -1
  return history.findIndex((item) => item === message || (message.streamId && item.streamId === message.streamId))
}

const updateStreamingPlaceholder = (history, placeholder, text) => {
  const idx = findMessageIndex(history, placeholder)
  if (idx === -1) return
  history[idx].text = text
  history[idx].time = formatTime()
}

const createStreamingPlaceholderUpdater = (history, placeholder) => {
  let sourceText = ''
  let visibleText = ''
  let renderTimer = null

  const stop = () => {
    if (renderTimer) {
      window.clearInterval(renderTimer)
      renderTimer = null
    }
  }

  const renderStep = () => {
    const remaining = sourceText.length - visibleText.length
    if (remaining <= 0) {
      stop()
      return
    }
    const step = Math.min(
      STREAM_MAX_CHARS_PER_TICK,
      Math.max(STREAM_MIN_CHARS_PER_TICK, Math.ceil(remaining / 6))
    )
    visibleText = sourceText.slice(0, visibleText.length + step)
    updateStreamingPlaceholder(history, placeholder, visibleText)
    scheduleMessagesScrollToBottom()
  }

  const start = () => {
    if (!renderTimer) {
      renderTimer = window.setInterval(renderStep, STREAM_RENDER_INTERVAL_MS)
    }
  }

  return {
    append(chunk = '') {
      sourceText += chunk
      start()
    },
    getText() {
      return sourceText
    },
    stop
  }
}

const updateAnswer = (history, placeholder, data, fallbackReply = '') => {
  const { finalText, thinking } = parseReply(data?.reply || fallbackReply)
  const idx = findMessageIndex(history, placeholder)
  if (idx !== -1) {
    history.splice(idx, 1, {
      ...placeholder,
      text: finalText,
      thinking,
      showThinking: false,
      graph: data?.graph,
      csvExportId: exportIdFromUrl(data?.csvDownloadUrl),
      time: formatTime(),
      pending: false
    })
  }
}

const shouldFallbackToJson = (error) => {
  if (error?.streamEvent) return false
  if (error?.code === 'STREAM_UNSUPPORTED') return true
  return [404, 405, 501].includes(Number(error?.status || 0))
}

const filenameFromDisposition = (disposition = '') => {
  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i)
  if (utf8Match?.[1]) {
    return decodeURIComponent(utf8Match[1])
  }
  const match = disposition.match(/filename="?([^"]+)"?/i)
  return match?.[1] || 'ai-export.csv'
}

const parseBlobError = async (data) => {
  if (!(data instanceof Blob) || !data.type?.includes('application/json')) {
    return null
  }
  try {
    return JSON.parse(await data.text())
  } catch (error) {
    return null
  }
}

const csvDownloadErrorMessage = async (error, exportId) => {
  const status = error?.response?.status
  const body = await parseBlobError(error?.response?.data)
  if (status === 404 || body?.code === 'EXPORT_NOT_AVAILABLE') {
    expiredCsvExportIds.add(exportId)
    return '完整 CSV 结果已过期或不存在，请重新提问生成。'
  }
  if (status === 401) {
    return '登录状态已失效，请重新登录后再下载。'
  }
  return 'CSV下载失败，请稍后重试。'
}

const downloadCsv = async (exportId) => {
  if (downloadingCsvId.value) return
  downloadingCsvId.value = exportId
  try {
    const response = await downloadAiExport(`/ai/exports/${encodeURIComponent(exportId)}`)
    const blob = new Blob([response.data], {
      type: response.headers?.['content-type'] || 'text/csv;charset=UTF-8'
    })
    const objectUrl = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = filenameFromDisposition(response.headers?.['content-disposition'])
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(objectUrl)
  } catch (error) {
    ElMessage.error(await csvDownloadErrorMessage(error, exportId))
  } finally {
    downloadingCsvId.value = ''
  }
}

onMounted(() => {
  if (!isResearch.value) loadConversations(mode.value, true)
})

onBeforeUnmount(() => {
  activeChatRequest?.controller.abort()
  activeChatRequest?.stop()
  if (streamScrollTimer) {
    window.clearTimeout(streamScrollTimer)
    streamScrollTimer = null
  }
})

const sendMessage = async () => {
  const text = inputText.value.trim()
  if (!text || isLoading.value || isConversationOpening.value) return

  const requestMode = mode.value
  const isAcademic = requestMode === 'academic'
  const history = chatHistory[requestMode]
  const currentTime = formatTime()

  errorMessage.value = ''
  isLoading.value = true
  history.push({ type: 'user', text, time: currentTime })
  inputText.value = ''

  const payload = isAcademic ? buildAcademicPayload() : buildGeneralPayload(text)
  const placeholder = {
    streamId: `${requestMode}-stream-${Date.now()}`,
    type: 'bot',
    text: t('model.generating'),
    time: currentTime,
    pending: true
  }
  history.push(placeholder)
  scrollMessagesToBottom()

  const streamChat = isAcademic ? aichatWithLlmStream : chatWithLlmStream
  const requestJson = isAcademic ? aichatWithLlm : chatWithLlm
  const controller = new AbortController()
  const streamUpdater = createStreamingPlaceholderUpdater(history, placeholder)
  activeChatRequest = { controller, stop: streamUpdater.stop }

  try {
    let responseData
    try {
      responseData = await streamChat(payload, {
        signal: controller.signal,
        onDelta: ({ text: chunk }) => {
          if (chunk) streamUpdater.append(chunk)
        }
      })
    } catch (error) {
      if (streamUpdater.getText() || !shouldFallbackToJson(error)) throw error
      const response = await requestJson(payload)
      if (response.code !== 200 || !response.data) {
        throw new Error(t('model.generalModeErrorFallback'))
      }
      responseData = response.data
    }

    if (controller.signal.aborted) return
    const streamedReply = streamUpdater.getText()
    if (!responseData?.reply && !streamedReply) {
      throw new Error(t('model.generalModeErrorFallback'))
    }
    updateAnswer(history, placeholder, responseData, streamedReply)
    loadConversations(requestMode)
  } catch (error) {
    if (controller.signal.aborted) return
    const message = extractErrorMessage(error)
    const streamedReply = streamUpdater.getText()
    if (streamedReply) {
      updateAnswer(history, placeholder, null, streamedReply)
    } else {
      const index = findMessageIndex(history, placeholder)
      if (index !== -1) {
        history.splice(index, 1, {
          ...placeholder,
          text: message,
          pending: false,
          isError: true
        })
      }
    }
    if (mode.value === requestMode) errorMessage.value = message
    ElMessage.error(message)
  } finally {
    streamUpdater.stop()
    activeChatRequest = null
    isLoading.value = false
    if (!controller.signal.aborted && mode.value === requestMode) scrollMessagesToBottom()
  }
}
</script>

<style scoped>
.qa-container {
  background: var(--el-bg-color);
  border-radius: 16px;
  padding: 28px;
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
  width: 100%;
  min-height: 70vh;
}

.qa-container.research-workspace {
  width: 100%;
  min-height: 0;
  padding: 0;
  overflow: hidden;
  border: 1px solid var(--theme-line);
  border-radius: 16px;
  background: var(--el-bg-color);
  box-shadow: 0 12px 36px rgba(var(--theme-rgb), .06);
}
.research-workspace .qa-workspace {
  height: min(760px, calc(100vh - 206px));
  min-height: 520px;
  grid-template-columns: 244px minmax(0, 1fr);
  gap: 0;
  align-items: stretch;
}
.research-workspace .history-panel {
  height: 100%;
  max-height: none;
  padding: 18px 14px;
  position: static;
  border: 0;
  border-inline-end: 1px solid var(--theme-line);
  border-radius: 0;
  background: var(--theme-surface);
}
.research-workspace .history-header { margin: 0 0 14px; }
.research-workspace .history-header h3 { color: var(--theme-ink); font-size: 14px; }
.research-workspace .history-new-btn {
  min-height: 36px;
  padding: 0 10px;
  border-radius: 9px;
  background: var(--theme-solid);
  font-size: 12px;
  transition: background-color 150ms ease, box-shadow 180ms ease, opacity 150ms ease;
}
.research-workspace .history-new-btn:hover:not(:disabled) {
  background: var(--palette-deep);
  box-shadow: 0 3px 10px rgba(var(--theme-rgb), .18);
}
.history-search {
  min-height: 36px;
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 0 9px;
  border: 1px solid var(--theme-line);
  border-radius: 9px;
  background: var(--el-bg-color);
  color: var(--theme-muted);
}
.history-search:focus-within { border-color: var(--theme-light); box-shadow: 0 0 0 3px rgba(var(--theme-rgb), .08); }
.history-search input { width: 100%; min-width: 0; border: 0; outline: 0; background: transparent; color: var(--theme-ink); font: inherit; font-size: 12px; }
.history-search input::placeholder { color: var(--theme-muted); }
.history-search button { display: grid; place-items: center; width: 25px; height: 25px; flex: none; border: 0; border-radius: 6px; color: var(--theme-muted); background: transparent; cursor: pointer; }
.research-workspace #qa-history-content { padding-top: 9px; }
.research-workspace .history-list { max-height: none; gap: 4px; overflow: auto; }
.research-workspace .history-item { min-height: 56px; padding: 9px 10px; border: 0; background: transparent; transition: background-color 160ms ease, opacity 160ms ease; }
.research-workspace .history-item:hover { background: var(--theme-bg); }
.research-workspace .history-item.active { background: var(--theme-soft); box-shadow: inset 2px 0 var(--theme-dark); }
.research-workspace .history-item.active .history-title { color: var(--theme-dark); }
.research-workspace .history-title { color: var(--theme-text); font-size: 12px; font-weight: 550; }
.research-workspace .history-meta { margin-top: 4px; font-size: 11px; }
.research-workspace .history-more-btn { margin-top: 6px; border-color: var(--theme-line); color: var(--theme-dark); }
.research-workspace .qa-main { min-height: 0; padding: 18px 20px 14px; display: flex; flex-direction: column; }
.research-toolbar { min-height: 48px; margin-bottom: 12px; display: flex; align-items: center; gap: 14px; }
.research-agent-info { min-width: 0; display: flex; align-items: baseline; gap: 8px; }
.research-workspace .research-agent-info:empty { display: none; }
.research-agent-label { color: var(--theme-muted); font-size: 11px; }
.research-agent-name { overflow: hidden; color: var(--theme-ink); font-size: 14px; font-weight: 650; text-overflow: ellipsis; white-space: nowrap; }
.research-workspace .research-agent-select { width: 205px; flex: none; }
.research-workspace .research-agent-select .el-select__wrapper { min-height: 36px; border-radius: 9px; box-shadow: 0 0 0 1px var(--theme-line) inset; }
.research-live-status { display: inline-flex; align-items: center; gap: 6px; color: var(--status-success); font-size: 11px; white-space: nowrap; }
.research-live-status i { width: 7px; height: 7px; border-radius: 50%; background: #2e9a68; }
.research-workspace .error-banner { flex: none; margin: 0 0 10px; }
.research-retry { flex: none; min-height: 34px; margin-inline-start: auto; padding: 0 10px; border: 1px solid var(--el-color-danger-light-5); border-radius: 8px; background: var(--el-bg-color); color: var(--status-danger); font: inherit; font-size: 12px; cursor: pointer; }
.research-retry:hover:not(:disabled) { background: var(--el-color-danger-light-9); }
.research-retry:disabled { opacity: .6; cursor: wait; }
.research-workspace .chat-area { min-height: 0; flex: 1; margin: 0; display: flex; flex-direction: column; border: 0; border-radius: 0; }
.research-workspace .chat-area { width: min(100%, 1120px); margin-inline: auto; border: 1px solid var(--theme-line); border-radius: 18px; overflow: hidden; background: var(--el-bg-color); resize: both; box-sizing: border-box; }
.research-workspace .messages { min-height: 0; max-height: none; flex: 1; padding: 14px clamp(12px, 3vw, 44px); background: var(--el-bg-color); }
.research-workspace .welcome-message { max-width: 660px; margin: auto; padding: 26px 16px 32px; color: var(--theme-muted); }
.research-workspace .welcome-message h3 { margin-bottom: 8px; color: var(--theme-ink); font-size: 21px; font-weight: 620; }
.research-workspace .welcome-message > p { margin: 0; font-size: 15px; line-height: 1.6; }
.research-prompts { margin-top: 22px; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; }
.research-prompts button { min-height: 66px; width: min(100%, 300px); padding: 10px 12px; border: 1px solid var(--theme-line); border-radius: 10px; background: var(--theme-surface); color: var(--theme-text); font: inherit; text-align: start; cursor: pointer; transition: color 160ms ease, background-color 160ms ease, border-color 160ms ease, transform 180ms cubic-bezier(.22,1,.36,1); }
.research-prompts button span { display: none; }
.research-prompts button strong { display: block; font-size: 14px; font-weight: 560; line-height: 1.6; }
.research-prompts button:hover:not(:disabled) { border-color: var(--theme-border); background: var(--theme-bg); color: var(--theme-dark); }
.research-prompts button:active:not(:disabled) { transform: translateY(1px); }
.research-workspace .message { max-width: 860px; margin: 0 auto 20px; animation: research-message-enter 260ms cubic-bezier(.22,1,.36,1) both; }
@keyframes research-message-enter { from { opacity: 0; transform: translateY(7px) scale(.99); } to { opacity: 1; transform: none; } }
.research-workspace .message-text { line-height: 1.75; }
.research-workspace .message.user .message-text { background: var(--theme-soft); color: var(--theme-ink); }
.research-workspace .message.bot .message-text { background: var(--el-bg-color); }
.research-workspace .research-files { flex: none; padding: 9px 12px 0; }
.research-workspace .input-area {
  position: relative;
  flex: none;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px 12px;
  padding: 11px 13px 8px;
  width: 100%;
  border: 0;
  border-top: 1px solid var(--theme-line);
  border-radius: 0;
  background: var(--el-bg-color);
  box-shadow: 0 4px 16px rgba(var(--theme-rgb), .055);
}
.research-workspace .research-composer { width: 100%; min-width: 0; min-height: 88px; max-width: 100%; max-height: 32vh; grid-column: 1 / -1; resize: both; overflow: auto; border: 0; padding: 4px 2px 0; font-family: inherit; font-size: 16px; line-height: 1.7; }
.research-workspace .research-composer:focus { border: 0; box-shadow: none; }
.research-controls { min-width: 0; }
.research-workspace .research-upload { min-height: 34px; padding: 6px 9px; border-color: var(--theme-line); border-radius: 8px; background: var(--el-bg-color); font-size: 12px; transition: background-color 150ms ease, border-color 150ms ease, opacity 150ms ease; }
.research-workspace .research-upload:hover:not(:disabled) { border-color: var(--theme-border); background: var(--theme-bg); }
.research-file-count { color: var(--theme-muted); font-size: 13px; }
.research-composer-hint { color: var(--theme-muted); font-size: 13px; }
.research-drop-overlay { position: absolute; z-index: 3; inset: 5px; display: flex; align-items: center; justify-content: center; gap: 11px; border: 2px dashed var(--theme-light); border-radius: 11px; background: var(--theme-bg); color: var(--theme-dark); pointer-events: none; animation: drop-fade 160ms ease both; }
.research-drop-overlay .el-icon { font-size: 20px; }
.research-drop-overlay strong { font-size: 15px; }
.research-upload-progress { grid-column: 1 / -1; position: relative; height: 4px; overflow: visible; border-radius: 5px; background: var(--theme-soft); }
.research-upload-progress > span { display: block; height: 100%; border-radius: inherit; background: var(--theme-primary); transition: width 180ms ease; }
.research-upload-progress small { position: absolute; top: 7px; right: 0; color: var(--theme-muted); font-size: 11px; }
@keyframes drop-fade { from { opacity: .6; } to { opacity: 1; } }
.research-workspace .send-btn { min-height: 36px; align-self: center; justify-content: center; padding: 0 14px; border-radius: 9px; background: var(--theme-solid); font-size: 13px; transition: background-color 150ms ease, box-shadow 160ms ease, opacity 150ms ease; }
.research-workspace .send-btn:hover:not(:disabled) { transform: none; background: var(--palette-deep); box-shadow: 0 3px 10px rgba(var(--theme-rgb), .18); }
.research-input-count { display: none; }
.research-workspace .qa-container *, .research-workspace * { min-width: 0; }
@media (max-width: 900px) {
  .research-workspace .qa-workspace { grid-template-columns: 210px minmax(0, 1fr); }
  .research-workspace .qa-main { padding-inline: 14px; }
}
@media (max-width: 700px) {
  .research-workspace { overflow: visible; }
  .research-workspace .qa-workspace { height: auto; min-height: 0; grid-template-columns: minmax(0, 1fr); }
  .research-workspace .history-panel { height: auto; max-height: none; padding: 8px 12px; border: 0; border-bottom: 1px solid var(--theme-line); }
  .research-workspace .history-header { margin: 0; }
  .research-workspace .history-header h3 { display: none; }
  .research-workspace .history-search { margin-top: 4px; transition: opacity 120ms ease, visibility 120ms ease; }
  .research-workspace .history-search input { font-size: 16px; }
  .research-workspace .history-panel:not(.history-open) .history-search { height: 0; min-height: 0; margin: 0; padding: 0; border: 0; opacity: 0; visibility: hidden; overflow: hidden; }
  .research-workspace #qa-history-content { max-height: 260px; padding-top: 6px; overflow: auto; transition: opacity 120ms ease, max-height 220ms cubic-bezier(.22,1,.36,1); }
  .research-workspace .history-panel:not(.history-open) #qa-history-content { max-height: 0; padding-block: 0; opacity: 0; visibility: hidden; transition: opacity 100ms ease, visibility 0s 100ms, max-height 180ms cubic-bezier(.22,1,.36,1) 100ms; }
  .research-workspace .history-list { max-height: 240px; }
  .research-workspace .qa-main { min-height: 64vh; padding: 10px; }
  .research-toolbar { min-height: 40px; margin-bottom: 6px; gap: 8px; }
  .research-agent-info { flex: 1; flex-wrap: wrap; gap: 3px 6px; }
  .research-agent-label { width: 100%; font-size: 10px; }
  .research-agent-name { font-size: 13px; }
  .research-workspace .research-agent-select { width: min(46%, 180px); }
  .research-workspace .research-agent-select .el-select__wrapper { min-height: 38px; }
  .research-workspace .messages { min-height: 38vh; padding: 10px 2px; }
  .research-workspace .welcome-message { padding: 26px 8px; }
  .research-workspace .welcome-message h3 { font-size: 18px; }
  .research-prompts { margin-top: 16px; justify-content: flex-start; }
  .research-prompts button { min-height: 58px; width: 100%; padding: 9px 11px; }
  .research-prompts button span { font-size: 11px; }
  .research-prompts button strong { font-size: 14px; }
  .research-workspace .message { gap: 8px; margin-bottom: 14px; }
  .research-workspace .message-avatar { width: 28px; height: 28px; flex: none; }
  .research-workspace .input-area { grid-template-columns: minmax(0,1fr) auto; gap: 8px; padding: 10px; }
  .research-workspace .research-composer { min-height: 64px; max-height: 24vh; font-size: 16px; resize: both; }
  .research-controls { display: flex; flex-wrap: wrap; }
  .research-composer-hint { font-size: 11px; }
  .research-workspace .research-upload { min-height: 44px; }
  .research-workspace .send-btn { min-height: 44px; }
  .research-input-count { font-size: 11px; }
}
@media (prefers-reduced-motion: reduce) {
  .research-workspace .message { animation: reduced-motion-fade 160ms ease both; }
  .research-workspace .history-item:active,
  .research-workspace .history-new-btn:active,
  .research-workspace .send-btn:active { transform: none; }
}

.qa-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 15px;
}

.qa-header h2 {
  margin: 0;
  color: var(--theme-dark);
  display: flex;
  align-items: center;
  gap: 10px;
}

.qa-workspace {
  display: grid;
  grid-template-columns: minmax(220px, 260px) minmax(0, 1fr);
  gap: 18px;
  align-items: start;
}

.qa-main {
  min-width: 0;
}

.history-panel {
  border: 1px solid var(--theme-line);
  border-radius: 12px;
  background: var(--theme-surface);
  padding: 12px;
  position: sticky;
  top: 92px;
  max-height: calc(100vh - 120px);
  overflow: hidden;
}

.history-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
}

.history-header h3 {
  margin: 0;
  color: var(--theme-dark);
  font-size: 15px;
}

.history-new-btn {
  border: none;
  border-radius: 8px;
  background: var(--theme-solid);
  color: white;
  padding: 7px 10px;
  font-size: 12px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 4px;
}

.history-item:active,
.history-new-btn:active,
.mobile-history-toggle:active {
  opacity: .72;
  transform: scale(.98);
}

.history-new-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.history-state {
  padding: 18px 8px;
  color: var(--theme-muted);
  font-size: 13px;
  text-align: center;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-height: calc(100vh - 178px);
  overflow-y: auto;
}

.history-item {
  display: flex;
  align-items: center;
  gap: 8px;
  border-radius: 8px;
  padding: 9px 8px;
  color: var(--theme-text);
  cursor: pointer;
  border: 1px solid transparent;
  background: var(--el-bg-color);
}

.history-item:hover,
.history-item:focus {
  border-color: var(--theme-border);
  outline: none;
}

.history-item.active {
  background: var(--theme-bg);
  border-color: var(--theme-primary);
}

.history-item-main {
  min-width: 0;
  flex: 1;
}

.history-title {
  display: block;
  color: var(--theme-ink);
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.history-meta {
  display: block;
  margin-top: 3px;
  color: var(--theme-muted);
  font-size: 11px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.history-actions {
  display: flex;
  align-items: center;
  gap: 2px;
  flex-shrink: 0;
}

.history-rename {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 26px 26px;
  gap: 4px;
  align-items: center;
}

.history-rename-input {
  width: 100%;
  min-width: 0;
  border: 1px solid var(--theme-border);
  border-radius: 6px;
  padding: 5px 7px;
  color: var(--theme-ink);
  font-size: 12px;
  outline: none;
}

.history-rename-input:focus {
  border-color: var(--theme-primary);
  box-shadow: 0 0 0 2px rgba(var(--theme-rgb), 0.1);
}

.history-icon-btn {
  width: 26px;
  height: 26px;
  border: none;
  border-radius: 6px;
  background: transparent;
  color: var(--theme-muted);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.history-icon-btn:hover:not(:disabled) {
  background: var(--theme-bg);
  color: var(--theme-dark);
}

.history-delete-btn:hover:not(:disabled) {
  background: var(--el-color-danger-light-9);
  color: var(--status-danger);
}

.history-icon-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.history-more-btn {
  width: 100%;
  border: 1px dashed var(--theme-border);
  border-radius: 8px;
  background: var(--theme-surface);
  color: var(--theme-primary);
  padding: 8px;
  font-size: 12px;
  cursor: pointer;
}

.history-more-btn:hover:not(:disabled) {
  background: var(--theme-bg);
}

.history-more-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.header-icon {
  font-size: 28px;
}

.mode-selector {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.mode-btn {
  padding: 10px 20px;
  border: 2px solid var(--theme-primary);
  background: var(--el-bg-color);
  border-radius: 8px;
  cursor: pointer;
  transition: opacity 160ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms ease, color 160ms ease, background-color 160ms ease, border-color 160ms ease;
  font-size: 14px;
  font-weight: 500;
  color: var(--theme-primary);
  display: flex;
  align-items: center;
  gap: 6px;
}

.mode-btn:hover {
  background: var(--theme-bg);
}

.mode-btn.active {
  background: var(--theme-gradient);
  color: white;
  border-color: transparent;
}

.mode-description {
  background: var(--theme-bg);
  padding: 15px;
  border-radius: 8px;
  margin-bottom: 20px;
}

.mode-description p {
  margin: 0;
  color: var(--el-text-color-primary);
  line-height: 1.6;
}

.error-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-radius: 8px;
  border: 1px solid var(--el-color-danger-light-5);
  background: var(--el-color-danger-light-9);
  color: var(--status-danger);
  margin-bottom: 16px;
}

.chat-area {
  border: 2px solid var(--el-border-color);
  border-radius: 12px;
  overflow: hidden;
  margin-bottom: 20px;
}

.messages.switching {
  opacity: .62;
}

.messages {
  transition: opacity 160ms cubic-bezier(0.22, 1, 0.36, 1);
  max-height: 65vh;
  overflow-y: auto;
  padding: 20px;
  background: var(--el-fill-color-lighter);
}

.welcome-message {
  text-align: center;
  padding: 60px 20px;
  color: var(--el-text-color-regular);
}

.welcome-message h3 {
  color: var(--theme-primary);
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.message {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
  animation: slideIn 0.3s ease;
}

@keyframes slideIn {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.message.user {
  flex-direction: row-reverse;
}

.message-avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--theme-gradient);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  flex-shrink: 0;
  color: white;
}

.message-avatar .el-icon {
  font-size: 22px;
}

.assistant-avatar-img {
  width: 100%;
  height: 100%;
  display: block;
  border-radius: 50%;
  object-fit: cover;
}

.message.user .message-avatar {
  background: var(--theme-gradient);
}

.message-content {
  max-width: 70%;
}

.message-content.has-graph {
  width: min(100%, 720px);
  max-width: calc(100% - 52px);
  min-width: 0;
}

.message.user .message-content {
  text-align: right;
}

.message-text {
  background: var(--el-bg-color);
  padding: 12px 16px;
  border-radius: 12px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  line-height: 1.6;
  overflow-wrap: anywhere;
}

.message-text :deep(p) { margin: 0 0 12px; }
.message-text :deep(p:last-child) { margin-bottom: 0; }
.message-text :deep(.markdown-heading) { padding-bottom: 7px; border-bottom: 1px solid var(--theme-line); }
.message-text :deep(.markdown-link) { color: var(--theme-dark); text-decoration: underline; text-decoration-color: var(--theme-border); text-underline-offset: 3px; overflow-wrap: anywhere; }
.message-text :deep(.markdown-link:hover) { color: var(--theme-ink); text-decoration-color: currentColor; }
.message-text :deep(blockquote) { margin: 12px 0; padding: 9px 13px; border-left: 3px solid var(--theme-light); border-radius: 0 8px 8px 0; background: var(--theme-bg); color: var(--theme-text); }
.message-text :deep(.markdown-code-block) { margin: 12px 0; overflow: hidden; border: 1px solid var(--theme-line); border-radius: 9px; background: var(--theme-bg); }
.message-text :deep(.markdown-code-block pre) { margin: 0; padding: 13px 15px; overflow-x: auto; }
.message-text :deep(.markdown-code-block code) { padding: 0; background: transparent; color: var(--theme-text); font-size: 12px; line-height: 1.65; }
.message-text :deep(.code-language) { display: block; padding: 6px 12px; border-bottom: 1px solid var(--theme-line); color: var(--theme-muted); font-size: 10px; }
.message-text :deep(ul), .message-text :deep(ol) { padding-left: 22px; }
.message-text :deep(li + li) { margin-top: 5px; }

.message-text :deep(code) {
  padding: 2px 5px;
  border-radius: 4px;
  background: var(--theme-bg);
  color: var(--theme-dark);
  font-family: Consolas, Monaco, monospace;
  font-size: 0.92em;
}

.message-text :deep(.markdown-heading) {
  margin: 14px 0 8px;
  color: var(--theme-dark);
  font-size: 15px;
  font-weight: 700;
  line-height: 1.4;
}

.message-text :deep(.markdown-hr) {
  border: none;
  border-top: 1px solid var(--theme-line);
  margin: 14px 0;
}

.message-text :deep(.markdown-list) {
  margin: 8px 0 10px 18px;
  padding: 0;
}

.message-text :deep(.markdown-list li) {
  margin: 4px 0;
  padding-left: 2px;
}

.message-text :deep(.markdown-table-wrap) {
  max-width: 100%;
  overflow-x: auto;
  margin: 12px 0;
  border: 1px solid var(--theme-line);
  border-radius: 8px;
}

.message-text :deep(.markdown-table) {
  width: 100%;
  border-collapse: collapse;
  background: var(--el-bg-color);
  font-size: 13px;
  line-height: 1.5;
}

.message-text :deep(.markdown-table th),
.message-text :deep(.markdown-table td) {
  padding: 8px 10px;
  border-bottom: 1px solid var(--theme-line);
  text-align: left;
  vertical-align: top;
  white-space: normal;
  word-break: break-word;
}

.message-text :deep(.markdown-table th) {
  background: var(--theme-bg);
  color: var(--theme-dark);
  font-weight: 600;
}

.message-text :deep(.markdown-table tr:last-child td) {
  border-bottom: none;
}

.message.user .message-text {
  background: var(--theme-gradient);
  color: white;
}

.thinking-block {
  margin-bottom: 8px;
  background: var(--el-fill-color-light);
  border: 1px solid var(--el-border-color-light);
  border-radius: 10px;
  padding: 8px 10px;
}

.thinking-header {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--theme-dark);
  margin-bottom: 6px;
  cursor: pointer;
}

.thinking-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--theme-dark);
  display: inline-block;
}

.thinking-title {
  font-weight: 600;
}

.thinking-text {
  font-size: 13px;
  color: var(--el-text-color-regular);
  line-height: 1.5;
  white-space: pre-wrap;
}

.thinking-toggle {
  margin-left: auto;
  font-size: 12px;
  color: var(--theme-primary);
}

.message.pending .message-text {
  background: var(--theme-bg);
  color: var(--el-text-color-regular);
}

.message.error .message-text {
  background: var(--el-color-danger-light-9);
  color: var(--status-danger);
}

.message-time {
  font-size: 12px;
  color: var(--theme-muted);
  margin-top: 5px;
}

.input-area {
  display: flex;
  gap: 10px;
  padding: 15px;
  background: var(--el-bg-color);
  border-top: 2px solid var(--el-border-color);
}

.result-actions {
  display: flex;
  margin-top: 12px;
}

.research-input-area {
  align-items: center;
  flex-wrap: wrap;
}

.research-input-area .qa-input {
  min-width: min(100%, 12rem);
}

.research-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.research-agent-select {
  width: 135px;
}

.research-upload {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px;
  color: var(--theme-dark);
  background: var(--theme-bg);
  border: 1px solid var(--theme-line);
  border-radius: 8px;
  cursor: pointer;
  white-space: nowrap;
}

.research-upload:disabled,
.research-file button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.research-files,
.research-attachment-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 15px 0;
}

.research-attachment-list {
  list-style: none;
  padding: 0;
  margin: 8px 0 0;
}

.research-file,
.research-attachment-list li {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  max-width: 100%;
  overflow-wrap: anywhere;
  padding: 4px 8px;
  border-radius: 6px;
  background: var(--theme-bg);
  color: var(--theme-dark);
  font-size: 13px;
}

.research-file span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.research-file button {
  display: inline-flex;
  padding: 3px;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.research-artifacts {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 12px;
}

.research-artifact {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--theme-line);
  border-radius: 8px;
  background: var(--theme-surface);
  color: var(--theme-dark);
  font: inherit;
  font-size: 14px;
  text-align: start;
  overflow-wrap: anywhere;
  cursor: pointer;
}

.research-artifact:hover,
.research-file-icon,
.research-download-icon {
  flex: none;
}

.research-download-icon {
  margin-inline-start: auto;
}

.qa-input {
  flex: 1;
  padding: 12px 16px;
  border: 2px solid var(--el-border-color);
  border-radius: 8px;
  font-size: 14px;
  transition: opacity 160ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms ease, color 160ms ease, background-color 160ms ease, border-color 160ms ease;
}

.qa-input:focus {
  outline: none;
  border-color: var(--theme-primary);
  box-shadow: 0 0 0 3px rgba(var(--theme-rgb), 0.1);
}

.send-btn {
  padding: 12px 24px;
  background: var(--theme-gradient);
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: opacity 160ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms ease, color 160ms ease, background-color 160ms ease, border-color 160ms ease;
  display: flex;
  align-items: center;
  gap: 6px;
}

.qa-container {
  animation: qa-enter 420ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

@keyframes qa-enter {
  from { opacity: 0; transform: translateY(8px) scale(0.99); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

@media (prefers-reduced-motion: reduce) {
  .qa-container {
    animation: reduced-motion-fade 160ms ease both;
  }

  .qa-container * {
    animation: none !important;
    transition-property: opacity, color, background-color, border-color, box-shadow !important;
    transform: none !important;
  }
}

.send-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px var(--theme-shadow);
}

.send-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.quick-questions {
  margin-top: 20px;
}

.quick-questions h4 {
  color: var(--theme-dark);
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.question-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.question-tag {
  padding: 8px 16px;
  background: var(--theme-bg);
  border: 1px solid var(--theme-primary);
  border-radius: 20px;
  cursor: pointer;
  transition: opacity 160ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms ease, color 160ms ease, background-color 160ms ease, border-color 160ms ease;
  font-size: 14px;
  color: var(--theme-primary);
}

.question-tag:hover {
  background: var(--theme-solid);
  color: white;
  transform: translateY(-2px);
}

.download-btn {
  border: none;
  padding: 8px 12px;
  background: var(--theme-gradient);
  color: white;
  border-radius: 8px;
  font-size: 13px;
  transition: opacity 160ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms ease, color 160ms ease, background-color 160ms ease, border-color 160ms ease;
  cursor: pointer;
}

.download-btn:hover:not(:disabled) {
  opacity: 0.9;
}

.download-btn:disabled {
  cursor: not-allowed;
  opacity: 0.65;
}

.mobile-history-toggle {
  display: none;
}

@media (max-width: 900px) {
  .qa-workspace {
    grid-template-columns: 1fr;
  }

  .history-panel {
    position: static;
    max-height: none;
  }

  .history-list {
    max-height: 220px;
  }
}

@media (max-width: 768px) {
  .qa-container {
    padding: 12px;
  }

  .qa-header {
    margin-bottom: 12px;
    gap: 10px;
  }

  .qa-header h2 {
    font-size: 20px;
  }

  .qa-workspace,
  .mode-selector {
    gap: 8px;
  }

  .mode-btn {
    min-height: 44px;
    padding: 6px 8px;
    font-size: 13px;
  }

  .history-panel {
    padding: 4px 8px;
  }

  .history-header {
    margin-bottom: 0;
  }

  .history-header h3 {
    display: none;
  }

  #qa-history-content {
    max-height: 290px;
    overflow: hidden;
    transition: max-height 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 140ms ease 60ms;
  }

  .history-panel:not(.history-open) #qa-history-content {
    max-height: 0;
    padding-block: 0;
    opacity: 0;
    visibility: hidden;
    transition: opacity 100ms ease, visibility 0s 100ms, max-height 220ms cubic-bezier(0.22, 1, 0.36, 1) 100ms;
  }

  .mobile-history-toggle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 44px;
    padding: 0 4px;
    border: 0;
    background: transparent;
    color: var(--theme-dark);
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;
  }

  .history-new-btn {
    min-height: 44px;
  }

  #qa-history-content {
    padding: 4px 0;
  }

  .mode-description {
    margin-bottom: 10px;
    padding: 10px;
  }

  .messages,
  .input-area {
    padding: 10px;
  }

  .qa-input {
    min-width: 0;
    padding: 10px;
    font-size: 16px;
  }

  .research-input-area .qa-input {
    flex-basis: auto;
    min-width: 0;
  }

  .research-controls {
    flex: 1 1 0;
    min-width: 0;
  }

  .research-workspace .research-composer { min-height: 86px; max-height: 34vh; padding: 5px 3px; }
  .research-workspace .input-area { align-items: center; }

  .research-agent-select {
    max-width: 100%;
  }

  .send-btn {
    padding: 10px 12px;
    min-height: 44px;
    white-space: nowrap;
  }
}

/* Agent-only layout overrides are scoped by the research-workspace class. */
.research-workspace .qa-workspace{height:100%;min-height:0;grid-template-rows:minmax(0,1fr)}
.research-workspace .history-panel{min-height:0;display:flex;flex-direction:column}
.research-workspace #qa-history-content{min-height:0;flex:1;overflow:auto}
.research-workspace .qa-main{flex:1;min-height:0;height:100%;padding:12px 16px 10px}
.research-workspace .chat-area{min-height:0;flex:1}
.research-workspace .messages{min-height:0;flex:1;overflow:auto;overscroll-behavior:contain}
.research-workspace .message{width:min(100%,860px);max-width:860px}
.research-workspace .message-content,.research-workspace .message-text{width:100%;max-width:none}
.research-workspace .message.bot .message-text{padding:0 2px}
.research-workspace .message.bot .message-content{min-width:0}
.research-workspace .message.bot .message-time{display:none}
.research-workspace .rendered-answer.is-streaming:after{content:'';display:inline-block;width:7px;height:1em;margin-left:5px;vertical-align:-.12em;border-radius:2px;background:var(--theme-primary);animation:answer-caret 800ms steps(2,end) infinite}
.research-workspace .input-area{width:min(100%,860px);margin-inline:auto}
.research-workspace .research-composer{min-height:68px;max-height:min(22vh,190px);resize:both}
@keyframes answer-caret{50%{opacity:0}}
@media(max-width:700px){
  .research-workspace{overflow:hidden}
  .research-workspace .qa-workspace{height:100%;min-height:0;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}
  .research-workspace .history-panel{height:auto;max-height:none;min-height:0;padding:5px 9px}
  .research-workspace .qa-main{height:100%;min-height:0;padding:6px}
  .research-workspace .messages{min-height:0;padding:8px 3px}
  .research-workspace .message{max-width:none}
  .research-workspace .input-area{flex:none;grid-template-columns:minmax(0,1fr) auto;gap:7px;padding:8px}
  .research-workspace .chat-area{width:100%;resize:none;border-radius:14px}
  .research-workspace .message{width:100%;max-width:none}
  .research-workspace .input-area{width:100%;margin-inline:0}
  .research-workspace .research-composer{min-height:58px;max-height:20dvh;resize:both}
  .research-workspace .research-controls{grid-column:1;display:flex;align-items:center;gap:7px}
  .research-workspace .research-composer-hint{display:none}
  .research-workspace .research-upload,.research-workspace .send-btn{min-height:40px}
}
@media(prefers-reduced-motion:reduce){.research-workspace .rendered-answer.is-streaming:after{animation:none;opacity:.65}}
</style>
