<template>
  <div class="help-container" :lang="locale">
    <header class="help-header">
      <h1>{{ t('help.title') }}</h1>
      <div class="help-search" role="search">
        <el-icon aria-hidden="true"><Search /></el-icon>
        <input v-model="query" type="search" :placeholder="t('help.search')" :aria-label="t('help.search')">
        <button v-if="query" type="button" :aria-label="t('help.clear')" @click="query = ''">
          <el-icon aria-hidden="true"><Close /></el-icon>
        </button>
      </div>
    </header>

    <section v-if="current" class="guide card" :aria-label="t('help.tutorials')">
      <nav class="topics" :aria-label="t('help.tutorials')">
        <button
          v-for="item in topics" :key="item.id" type="button" class="topic"
          :aria-pressed="item.id === current.id" @click="selected = item.id"
        >
          <el-icon aria-hidden="true"><component :is="item.icon" /></el-icon>
          {{ item.label }}
        </button>
        <el-dropdown v-if="tools.length" trigger="click" popper-class="site-dropdown" @command="selected = $event">
          <button type="button" class="topic" :class="{ active: current.tool }">
            <el-icon aria-hidden="true"><Tools /></el-icon>
            {{ t('nav.tool') }}
            <el-icon class="chevron" aria-hidden="true"><ArrowDown /></el-icon>
          </button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item v-for="item in tools" :key="item.id" :command="item.id" :icon="item.icon">
                {{ item.label }}
                <el-icon v-if="item.id === current.id" aria-hidden="true"><Check /></el-icon>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </nav>
      <label class="mobile-topics">
        <el-icon aria-hidden="true"><component :is="current.icon" /></el-icon>
        <select :value="current.id" :aria-label="t('help.tutorials')" @change="selected = $event.target.value">
          <option v-for="item in topics" :key="item.id" :value="item.id">{{ item.label }}</option>
          <optgroup v-if="tools.length" :label="t('nav.tool')">
            <option v-for="item in tools" :key="item.id" :value="item.id">{{ item.label }}</option>
          </optgroup>
        </select>
        <el-icon aria-hidden="true"><ArrowDown /></el-icon>
      </label>

      <article class="lesson" aria-live="polite" aria-atomic="true">
        <ResearchFigure class="lesson-art" :variant="current.art" />
        <div class="lesson-text">
          <h2>{{ current.title }}</h2>
          <ol>
            <li v-for="(step, index) in current.steps" :key="index">
              <span aria-hidden="true">{{ index + 1 }}</span>{{ step }}
            </li>
          </ol>
          <div class="action">
            <router-link class="btn btn-primary" :to="{ name: current.route }">
              {{ t('help.open', { page: current.label }) }}
              <el-icon aria-hidden="true"><Right /></el-icon>
            </router-link>
            <span v-if="needsLogin" class="login-hint"><el-icon aria-hidden="true"><Lock /></el-icon>{{ t('help.login') }}</span>
          </div>
        </div>
      </article>
    </section>

    <section v-if="questions.length || showAbout" class="faq" aria-labelledby="faq-heading">
      <h2 id="faq-heading">{{ t('help.faq.title') }}</h2>
      <div class="answers card">
        <details v-for="item in questions" :key="item.id" name="help-answer">
          <summary>{{ item.question }}<el-icon aria-hidden="true"><ArrowDown /></el-icon></summary>
          <p>{{ item.answer }}</p>
        </details>
        <details v-if="showAbout" name="help-answer">
          <summary>{{ t('help.about.title') }}<el-icon aria-hidden="true"><ArrowDown /></el-icon></summary>
          <div class="about">
            <img src="@/assets/help/stu-emblem.png" alt="" width="40" loading="lazy">
            <div>
              <p>{{ t('help.about.description') }}</p>
              <p>{{ t('help.about.notice') }}</p>
              <a :href="`mailto:${email}`">{{ email }}</a>
            </div>
          </div>
        </details>
      </div>
    </section>
    <div v-else-if="!current" class="no-results" role="status">
      <p>{{ t('help.empty') }}</p>
      <button type="button" @click="query = ''">{{ t('help.clear') }}</button>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useRouter } from 'vue-router'
import {
  Aim, ArrowDown, ChatDotRound, Check, Close, Connection, Cpu, DataAnalysis,
  FirstAidKit, Lock, Notebook, Right, Search, Share, Tools, EditPen
} from '@element-plus/icons-vue'
import { getUser } from '@/utils/auth'
import ResearchFigure from '@/components/ResearchFigure.vue'

const { t, tm, rt, locale } = useI18n()
const router = useRouter()
const email = '23yyxiao@stu.edu.cn'
const catalog = [
  { id: 'medicine', label: 'nav.medicine', route: 'Medicine', icon: Notebook, art: 'helix' },
  { id: 'graph', label: 'nav.knowledgeGraph', route: 'KnowledgeGraph', icon: Share, art: 'orbit' },
  { id: 'structure', label: 'nav.structure', route: 'Structure', icon: EditPen, art: 'helix' },
  { id: 'model', label: 'nav.model', route: 'Model', icon: ChatDotRound, art: 'wave' },
  { id: 'agent', label: 'nav.agent', route: 'Agent', icon: Cpu, art: 'orbit' },
  { id: 'cases', label: 'nav.toolAction1', route: 'MedicalCaseShow', icon: FirstAidKit, art: 'orbit', tool: true },
  { id: 'enrichment', label: 'nav.toolAction2', route: 'EnrichmentAnalysis', icon: DataAnalysis, art: 'wave', tool: true },
  { id: 'ppi', label: 'nav.toolAction3', route: 'PPIHubProteins', icon: Connection, art: 'wave', tool: true },
  { id: 'target', label: 'nav.toolAction4', route: 'TargetPrediction', icon: Aim, art: 'orbit', tool: true }
]
const selected = ref(catalog[0].id)
const query = ref('')
const matches = (...fields) => fields.some(field => field.toLowerCase().includes(query.value.trim().toLowerCase()))

// 教程与入口共用导航文案，过滤时不覆盖用户上一次选择。
const guides = computed(() => catalog.map(item => ({
  ...item,
  label: t(item.label),
  title: t(`help.guides.${item.id}.title`),
  steps: tm(`help.guides.${item.id}.steps`).map(step => rt(step))
})).filter(item => matches(item.label, item.title, ...item.steps, item.tool ? t('nav.tool') : '')))
const topics = computed(() => guides.value.filter(item => !item.tool))
const tools = computed(() => guides.value.filter(item => item.tool))
const current = computed(() => guides.value.find(item => item.id === selected.value) || guides.value[0])
const needsLogin = computed(() => current.value && router.resolve({ name: current.value.route }).meta.requiresAuth && !getUser()?.token)
const questions = computed(() => Object.entries(tm('help.faq'))
  .filter(([id]) => id !== 'title')
  .map(([id, item]) => ({ id, question: rt(item.question), answer: rt(item.answer) }))
  .filter(item => matches(item.question, item.answer)))
const showAbout = computed(() => matches(
  t('help.about.title'), t('help.about.description'), t('help.about.notice'), t('help.about.contact'), email
))
</script>

<style scoped>
.help-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 36px 20px 56px;
  color: var(--theme-text);
}

.help-header, .action, .help-search, .topics, .topic, .mobile-topics, summary {
  display: flex;
  align-items: center;
}

.help-header, summary { justify-content: space-between; }
.help-header { gap: 16px; margin-bottom: 22px; }
h1, h2, summary { color: var(--theme-ink); line-height: 1.4; }
h1 { font-size: 30px; }
button, input, select { font: inherit; color: inherit; background: none; border: 0; }
button, select, summary { cursor: pointer; }
:is(button, a, select, summary):focus-visible { outline: 2px solid var(--theme-primary); outline-offset: -3px; }

.help-search {
  width: min(316px, 48%);
  min-height: 42px;
  padding: 0 14px;
  gap: 10px;
  border: 1px solid var(--el-border-color);
  border-radius: 10px;
  background: var(--el-bg-color);
  color: var(--theme-muted);
  font-size: 18px;
}
.help-search:focus-within { border-color: var(--theme-primary); box-shadow: 0 0 0 3px var(--theme-line); }
.help-search input { min-width: 0; flex: 1; font-size: 14px; color: var(--theme-ink); outline: none; }
.help-search input::-webkit-search-cancel-button { display: none; }
.help-search button { display: grid; place-items: center; width: 28px; height: 32px; }

.help-container .card { padding: 0; overflow: hidden; border-radius: 16px; }
.help-container .card:hover { transform: none; }
.topics { padding: 0 22px; gap: 6px; border-bottom: 1px solid var(--theme-line); }
.topics > * { flex: 1; }
.topic {
  position: relative;
  justify-content: center;
  gap: 9px;
  min-height: 62px;
  width: 100%;
  font-size: 16px;
  line-height: 1.4;
  color: var(--theme-text);
  white-space: nowrap;
}
.topic .el-icon, .mobile-topics .el-icon { font-size: 19px; }
.topic .chevron { font-size: 13px; }
.topic:hover, .topic.active, .topic[aria-pressed="true"] { color: var(--theme-dark); }
.topic.active, .topic[aria-pressed="true"] { font-weight: 600; }
.topic:is(.active, [aria-pressed="true"])::after {
  content: '';
  position: absolute;
  inset: auto 12% -1px;
  height: 3px;
  border-radius: 2px;
  background: var(--theme-primary);
}
.mobile-topics { display: none; }

.lesson { position: relative; isolation: isolate; }
.lesson-art {
  position: absolute;
  z-index: -1;
  right: 0;
  top: 0;
  width: 60%;
  height: 100%;
  mask-image: linear-gradient(to right, transparent 8%, black 42%);
}
.lesson-text { width: 55%; padding: 40px 0 42px clamp(32px, 4vw, 56px); }
.lesson h2 { font-size: clamp(26px, 2.6vw, 34px); font-weight: 700; text-wrap: balance; }
ol { list-style: none; margin: 24px 0 30px; }
li { display: flex; align-items: flex-start; gap: 14px; font-size: 16px; line-height: 26px; }
li + li { margin-top: 15px; }
li span {
  flex: 0 0 26px;
  text-align: center;
  border-radius: 50%;
  font-size: 14px;
  font-weight: 600;
  color: var(--theme-dark);
  background: var(--theme-soft);
}
.action { gap: 14px; flex-wrap: wrap; }
.btn, .login-hint { display: inline-flex; align-items: center; gap: 10px; }
.btn { text-decoration: none; padding: 11px 22px; line-height: 1.55; }
.btn:focus-visible { outline-color: white; }
.login-hint { font-size: 13px; color: var(--theme-muted); gap: 5px; }

.faq { margin-top: 36px; }
.faq h2 { margin-bottom: 16px; font-size: 22px; }
.answers details { margin-inline: 26px; }
.answers details + details { border-top: 1px solid var(--theme-line); }
summary { list-style: none; padding: 17px 0; gap: 14px; font-size: 16px; font-weight: 500; }
summary::-webkit-details-marker { display: none; }
summary .el-icon { flex: none; color: var(--theme-muted); }
details[open] summary, summary:hover, .answers a { color: var(--theme-dark); }
details[open] summary .el-icon { transform: rotate(180deg); }
.answers p { padding-bottom: 16px; font-size: 15px; line-height: 1.8; overflow-wrap: anywhere; }
.answers a { text-underline-offset: 3px; }
.about { display: flex; align-items: flex-start; gap: 18px; padding-bottom: 20px; font-size: 15px; }
.about img { flex: none; margin-top: 3px; }
.about p { padding-bottom: 6px; }
.about a { display: inline-block; margin-top: 4px; overflow-wrap: anywhere; }
.no-results { text-align: center; padding: 70px 0; }
.no-results button { padding: 10px; color: var(--theme-dark); }

@media (max-width: 1020px) {
  .topics { padding: 0 12px; }
  .topic { font-size: 14px; gap: 5px; }
  .topic .el-icon:not(.chevron) { display: none; }
  .lesson-text { padding-left: 28px; width: 58%; }
  .lesson-art { width: 53%; }
}
@media (max-width: 760px) {
  .help-container { padding: 24px 16px 36px; }
  .help-header { gap: 12px; margin-bottom: 16px; }
  h1 { font-size: 24px; }
  .help-search { padding: 0 10px; width: 52%; gap: 6px; }
  .topics { display: none; }
  .mobile-topics { display: flex; gap: 10px; padding: 0 20px; color: var(--theme-dark); }
  .mobile-topics select { flex: 1; min-width: 0; appearance: none; height: 50px; font-weight: 600; }
  .mobile-topics option { background: var(--el-bg-color); }
  .lesson { display: flex; flex-direction: column; }
  .lesson-art { position: static; width: 100%; height: clamp(128px, 43vw, 235px); mask-image: none; }
  .lesson-text { width: 100%; padding: 22px; }
  .lesson h2 { font-size: 24px; }
  ol { margin: 18px 0 22px; }
  li { gap: 10px; font-size: 15px; line-height: 24px; }
  li + li { margin-top: 12px; }
  li span { flex-basis: 24px; }
  .faq { margin-top: 26px; }
  .faq h2 { font-size: 20px; margin-bottom: 12px; }
  .answers details { margin-inline: 20px; }
  summary { font-size: 15px; }
  .about { gap: 12px; }
  .about img { width: 32px; }
}
@media (max-width: 480px) {
  .help-header { flex-direction: column; align-items: stretch; }
  .help-search { width: 100%; }
  .lesson-text { padding: 20px; }
}
</style>
