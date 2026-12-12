import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import {
  getResearchAgents, getResearchHistory, getResearchRun, listResearchConversations,
  streamResearchRun, submitResearchTurn
} from '@/api/llm'

const selectionKey = 'tcmseek-research-conversation'
const running = (state) => ['submitting', 'queued', 'in_progress', 'waiting_approval'].includes(state)
const REPLY_FRAME_MS = 32
const uuid = () => {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 15) | 64
  bytes[8] = (bytes[8] & 63) | 128
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

const encode = (file) => new Promise((resolve, reject) => {
  const reader = new FileReader()
  reader.onload = () => resolve({ name: file.name, contentBase64: reader.result.split(',')[1] })
  reader.onerror = reject
  reader.readAsDataURL(file)
})

export function useResearchChat(active, t, scroll) {
  const agents = ref([])
  const agent = ref('')
  const agentsLoading = ref(false)
  const agentsError = ref('')
  const id = ref('')
  const history = ref([])
  const turns = ref([])
  const files = shallowRef([])
  const input = ref('')
  const error = ref('')
  const listing = ref(false)
  const opening = ref(false)
  const submitting = ref(false)
  const hasMore = ref(false)
  const older = ref(false)
  const loadingOlder = ref(false)
  const agentAvailable = computed(() => agents.value.some((item) => item.id === agent.value))
  const latestRun = computed(() => turns.value.at(-1)?.run)
  const runActive = computed(() => Boolean(latestRun.value && running(latestRun.value.state)))
  const visibleReply = ref('')
  const catchingUp = computed(() => active.value && visibleReply.value !== (latestRun.value?.reply || ''))
  const busy = computed(() => runActive.value || catchingUp.value)
  let loadVersion = 0
  let feed = null
  let draftId = uuid()
  let retry = null
  let replyFrame = null
  let lastReplyFrame = 0

  function stopReplyAnimation() {
    if (replyFrame !== null) cancelAnimationFrame(replyFrame)
    replyFrame = null
    lastReplyFrame = 0
  }

  function renderReplyFrame(now) {
    replyFrame = null
    const reply = latestRun.value?.reply || ''
    if (reply === visibleReply.value) return
    if (now - lastReplyFrame >= REPLY_FRAME_MS) {
      const rendered = visibleReply.value
      if (reply.startsWith(rendered)) {
        const remaining = reply.length - rendered.length
        let end = rendered.length + Math.max(2, Math.ceil(remaining / 9))
        // Keep supplementary Unicode characters together when slicing a chunk.
        const nextUnit = reply.charCodeAt(end)
        if (nextUnit >= 0xDC00 && nextUnit <= 0xDFFF) end++
        visibleReply.value = reply.slice(0, end)
      } else {
        // A final snapshot can correct text already shown.
        visibleReply.value = reply
      }
      lastReplyFrame = now
      scroll(false)
    }
    if (visibleReply.value !== reply) replyFrame = requestAnimationFrame(renderReplyFrame)
  }

  const fail = (failure) => {
    error.value = failure?.response?.data?.message || t('research.requestFailed')
  }

  const remember = (value) => {
    if (value) sessionStorage.setItem(selectionKey, value)
    else sessionStorage.removeItem(selectionKey)
  }

  async function loadList(append = false) {
    if (listing.value) return
    listing.value = true
    try {
      const { data } = await listResearchConversations(append ? history.value.length : 0)
      history.value = append ? [...history.value, ...data.items] : data.items
      hasMore.value = data.hasMore
    } finally {
      listing.value = false
    }
  }

  async function select(conversationId) {
    const version = ++loadVersion
    opening.value = true
    error.value = ''
    try {
      const { data } = await getResearchHistory(conversationId)
      if (version !== loadVersion) return
      id.value = data.conversation.id
      remember(id.value)
      agent.value = data.conversation.agent
      turns.value = data.turns.slice().reverse()
      older.value = data.hasMore
      input.value = ''
      files.value = []
      retry = null
      if (active.value) scroll(true)
    } catch (failure) {
      if (version !== loadVersion) return
      if (failure.response?.status === 404 && !id.value) remember('')
      else fail(failure)
    } finally {
      if (version === loadVersion) opening.value = false
    }
  }

  function start(agentId = agentAvailable.value ? agent.value : agents.value[0]?.id || '') {
    if (submitting.value) return
    ++loadVersion
    opening.value = false
    id.value = ''
    remember('')
    draftId = uuid()
    agent.value = agentId
    turns.value = []
    older.value = false
    input.value = ''
    files.value = []
    error.value = ''
    retry = null
  }

  function selectAgent(agentId) {
    if (agentId === agent.value) return
    if (id.value) start(agentId)
    else agent.value = agentId
  }

  async function refreshAgents() {
    if (agentsLoading.value) return
    agentsLoading.value = true
    agentsError.value = ''
    try {
      const { data } = await getResearchAgents()
      agents.value = data
      if (!id.value && !submitting.value && !agentAvailable.value) agent.value = data[0]?.id || ''
    } catch (failure) {
      agentsError.value = failure?.response?.data?.message || t('research.agentsFailed')
    } finally {
      agentsLoading.value = false
    }
  }

  async function loadOlder() {
    if (loadingOlder.value || !id.value) return
    const version = loadVersion
    loadingOlder.value = true
    try {
      const { data } = await getResearchHistory(id.value, turns.value.length)
      if (version !== loadVersion) return
      turns.value.unshift(...data.turns.slice().reverse())
      older.value = data.hasMore
    } catch (failure) {
      if (version === loadVersion) fail(failure)
    } finally {
      loadingOlder.value = false
    }
  }

  function addFiles(selected) {
    const additions = Array.from(selected || [])
    if (files.value.length + additions.length > 4 || additions.some((file) => file.size > 2 * 1024 * 1024)) {
      error.value = t('research.fileLimit')
      return
    }
    if (additions.some((file) => file.name.length > 128)) {
      error.value = t('research.fileNameLimit')
      return
    }
    files.value = [...files.value, ...additions]
    error.value = ''
  }

  async function send() {
    const text = input.value.trim()
    if (!text || !agentAvailable.value || opening.value || submitting.value || busy.value) return
    submitting.value = true
    error.value = ''
    const conversationId = id.value || draftId
    const selectedFiles = files.value
    const selectedAgent = agent.value
    if (retry?.text !== text || retry.agent !== selectedAgent || retry.files !== selectedFiles) {
      retry = { text, files: selectedFiles, agent: selectedAgent, requestId: uuid() }
    }
    try {
      const encoded = await Promise.all(selectedFiles.map(encode))
      remember(conversationId)
      const { data } = await submitResearchTurn({
        conversationId, requestId: retry.requestId, agent: selectedAgent, input: text, files: encoded
      })
      id.value = conversationId
      if (!turns.value.some((turn) => turn.run.id === data.run.id)) turns.value.push(data)
      if (input.value.trim() === text) input.value = ''
      if (files.value === selectedFiles) files.value = []
      retry = null
      if (active.value) scroll(true)
      loadList().catch(fail)
    } catch (failure) {
      fail(failure)
    } finally {
      submitting.value = false
    }
  }

  const follow = async (runId, controller) => {
    const { signal } = controller
    const update = (run) => {
      if (signal.aborted || run.conversationId !== id.value || latestRun.value?.id !== runId) return
      if (Date.parse(run.updatedAt) < Date.parse(latestRun.value.updatedAt) || !running(latestRun.value.state)) return
      turns.value.at(-1).run = run
      if (active.value) {
        if (catchingUp.value && replyFrame === null) replyFrame = requestAnimationFrame(renderReplyFrame)
        scroll(false)
      }
    }
    while (!signal.aborted && latestRun.value?.id === runId && runActive.value) {
      try {
        await streamResearchRun(runId, { signal, onRun: update })
      } catch {
        if (signal.aborted) return
        try {
          update((await getResearchRun(runId, signal)).data)
        } catch (failure) {
          if (signal.aborted) return
          if ([401, 403, 404].includes(failure.response?.status)) {
            fail(failure)
            return
          }
        }
      }
      if (!signal.aborted && runActive.value) await new Promise((resolve) => setTimeout(resolve, 1200))
    }
  }

  watch([active, () => latestRun.value?.id], () => {
    stopReplyAnimation()
    visibleReply.value = latestRun.value?.reply || ''
  })

  watch([active, () => latestRun.value?.id, runActive], ([enabled, runId, inProgress]) => {
    feed?.abort()
    if (enabled && runId && inProgress) {
      feed = new AbortController()
      void follow(runId, feed)
    }
  })

  watch(active, async (enabled) => {
    if (!enabled) return
    void refreshAgents()
    try {
      await loadList()
      const saved = sessionStorage.getItem(selectionKey)
      if (active.value && saved && !id.value && !submitting.value && !retry) await select(saved)
    } catch (failure) {
      fail(failure)
    }
  }, { immediate: true })

  onBeforeUnmount(() => {
    ++loadVersion
    feed?.abort()
    stopReplyAnimation()
  })

  return {
    agents, agent, agentsLoading, agentsError, agentAvailable, id, history, turns, files, input, error,
    listing, opening, submitting, hasMore, older, loadingOlder, busy, addFiles, select, selectAgent,
    refreshAgents, start, send, loadOlder, visibleReply, catchingUp, latestRun,
    loadMore: () => loadList(true).catch(fail)
  }
}
