<template>
  <main class="agent-page">
    <section v-if="!selectedAgent" class="directory" aria-labelledby="agent-title">
      <header class="directory-head">
        <div><div class="eyebrow"><i></i> TCMSeek · RESEARCH INTELLIGENCE</div><h1 id="agent-title">{{ $t('agent.title') }}</h1><p>{{ $t('agent.subtitle') }}</p></div>
        <div class="count"><b>{{ agents.length.toString().padStart(2, '0') }}</b><span>{{ $t('agent.available') }}</span></div>
      </header>
      <div v-if="loading" class="loading"><span class="spinner"></span>{{ $t('research.loadingAgents') }}</div>
      <div v-else-if="error" class="notice" role="alert"><span>{{ error }}</span><button type="button" @click="loadAgents">{{ $t('research.retry') }}</button></div>
      <div v-else-if="agents.length" class="agent-grid" :aria-label="$t('agent.directory')">
        <button v-for="(item,index) in agents" :key="item.id" class="agent-card" :class="['tone-a','tone-b','tone-c'][index%3]" type="button" @click="enter(item)">
          <span class="card-index">0{{ index+1 }}</span><span class="visual" aria-hidden="true"><img class="agent-art" :src="cardImage(item.id)" alt="" /><span class="art-shade"></span><span class="art-label">{{ cardDomain(item.id) }}</span></span>
          <span class="card-copy"><span class="domain">{{ cardDomain(item.id) }}</span><span class="card-title">{{ item.name }}</span><span class="card-description">{{ cardDescription(item.id) }}</span></span>
          <span class="card-action">{{ $t('agent.enter') }}<el-icon><ArrowRight /></el-icon></span>
        </button>
      </div>
      <div v-else class="empty">{{ $t('research.noAgents') }}</div>
      <footer class="directory-foot"><span class="foot-icon"><el-icon><Connection /></el-icon></span><span>{{ $t('agent.footer') }}</span><span class="online"><i></i>{{ $t('agent.online') }}</span></footer>
    </section>
<section v-else class="workbench">
      <header class="workbench-head">
        <button class="back" type="button" @click="leave"><el-icon><ArrowLeft /></el-icon>{{ $t('agent.allAgents') }}</button>
        <div class="workbench-agent"><span class="workbench-icon"><el-icon><component :is="cardIcon(selectedAgent.id)" /></el-icon></span><div><small>{{ cardDomain(selectedAgent.id) }}</small><h1>{{ selectedAgent.name }}</h1></div></div>
        <span class="workbench-online"><i></i>{{ $t('agent.online') }}</span>
      </header>
      <QuestionAnswer :key="selectedAgent.id" research-only :agent-id="selectedAgent.id" />
    </section>
  </main>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { ArrowLeft, ArrowRight, Connection, DataAnalysis, FirstAidKit } from '@element-plus/icons-vue'
import { getResearchAgents } from '@/api/llm'
import QuestionAnswer from '@/components/QuestionAnswer.vue'
import clinicalArt from '@/assets/agents/clinical-translation.webp'
import researchArt from '@/assets/agents/general-research.webp'
import formulaArt from '@/assets/agents/tcm-formula.webp'

const { t } = useI18n()
const agents = ref([])
const loading = ref(true)
const error = ref('')
const selectedAgent = ref(null)
const agentKind = (id) => id?.includes('clinical-translation') ? 'clinical'
  : id?.includes('tcm-formulas') ? 'formula' : 'research'
const cardIcon = (id) => ({ clinical: FirstAidKit, research: DataAnalysis, formula: Connection })[agentKind(id)]
const cardDomain = (id) => t(({ clinical: 'agent.domainClinical', research: 'agent.domainResearch', formula: 'agent.domainFormula' })[agentKind(id)])
const cardDescription = (id) => t(({ clinical: 'agent.descClinical', research: 'agent.descResearch', formula: 'agent.descFormula' })[agentKind(id)])
const cardImage = (id) => ({ clinical: clinicalArt, research: researchArt, formula: formulaArt })[agentKind(id)]
async function loadAgents() {
  loading.value = true; error.value = ''
  try { const response = await getResearchAgents(); agents.value = Array.isArray(response.data) ? response.data : [] }
  catch (failure) { error.value = failure?.response?.data?.message || t('research.agentsFailed') }
  finally { loading.value = false }
}
function enter(item) { selectedAgent.value = item }
function leave() { selectedAgent.value = null }
onMounted(loadAgents)
</script>

<style scoped>
.agent-page{--ink:var(--theme-ink);min-height:calc(100vh - 80px);padding:clamp(18px,3vw,42px);background:radial-gradient(ellipse at 82% 4%,rgba(var(--theme-rgb), .065),transparent 33%),var(--theme-bg);color:var(--ink)}
.directory,.workbench{max-width:1440px;margin:0 auto;animation:enter 520ms cubic-bezier(.22,1,.36,1) both}.directory-head{display:flex;align-items:flex-end;justify-content:space-between;gap:24px;margin:0 0 clamp(24px,4vh,46px)}.eyebrow{display:flex;align-items:center;gap:10px;color:var(--theme-muted);font-size:10px;font-weight:700;letter-spacing:.17em}.eyebrow i{width:24px;height:1px;background:var(--theme-primary)}.directory-head h1{margin:13px 0 8px;color:var(--theme-ink);font-size:clamp(28px,3.5vw,42px);font-weight:650;letter-spacing:-.035em;line-height:1.15}.directory-head p{margin:0;color:var(--theme-muted);font-size:14px;line-height:1.7}.count{display:flex;align-items:baseline;gap:9px;padding-bottom:4px;color:var(--theme-muted)}.count b{color:var(--theme-dark);font-size:32px;font-weight:600;font-variant-numeric:tabular-nums;letter-spacing:-.05em}.count span{font-size:12px}
.agent-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:18px}.agent-card{position:relative;min-height:390px;overflow:hidden;display:flex;flex-direction:column;align-items:stretch;padding:0;border:1px solid var(--theme-line);border-radius:15px;background:var(--el-bg-color);text-align:left;cursor:pointer;box-shadow:0 8px 28px rgba(var(--theme-rgb), .04);transition:transform 360ms cubic-bezier(.22,1,.36,1),border-color 240ms ease,box-shadow 300ms ease;animation:card-enter 560ms cubic-bezier(.22,1,.36,1) both}.agent-card:nth-child(2){animation-delay:70ms}.agent-card:nth-child(3){animation-delay:140ms}.agent-card:hover{transform:translateY(-5px);border-color:var(--theme-border);box-shadow:0 18px 40px rgba(var(--theme-rgb), .1)}.agent-card:focus-visible,.back:focus-visible{outline:3px solid var(--theme-light);outline-offset:3px}.card-index{position:absolute;z-index:1;top:17px;left:19px;color:var(--theme-primary);font-size:11px;letter-spacing:.08em}.visual{position:relative;height:170px;overflow:hidden;display:grid;place-items:center;background:linear-gradient(145deg,var(--theme-soft),var(--theme-line))}.tone-b .visual{background:linear-gradient(145deg,var(--theme-bg),var(--theme-line))}.tone-c .visual{background:linear-gradient(145deg,var(--theme-bg),var(--theme-line))}.orbit{position:absolute;width:118px;height:118px;border:1px solid rgba(var(--theme-rgb), .27);border-radius:50%;transform:rotate(-28deg) scaleY(.48)}.orbit-b{width:166px;height:166px;transform:rotate(48deg) scaleY(.48);border-color:rgba(var(--theme-rgb), .17)}.core{z-index:1;width:62px;height:62px;display:grid;place-items:center;border:1px solid var(--theme-border);border-radius:20px;background:var(--theme-glass);color:var(--theme-dark);font-size:26px;box-shadow:0 10px 25px rgba(var(--theme-rgb), .1);backdrop-filter:blur(8px);transition:transform 360ms cubic-bezier(.22,1,.36,1)}.agent-card:hover .core{transform:scale(1.08) rotate(-4deg)}.spark{position:absolute;top:42px;right:28%;width:5px;height:5px;border-radius:50%;background:var(--theme-primary);box-shadow:0 0 0 5px rgba(var(--theme-rgb), .1)}.card-copy{display:flex;flex:1;flex-direction:column;align-items:flex-start;padding:21px 23px 15px}.domain{color:var(--theme-text);font-size:10px;font-weight:700;letter-spacing:.12em}.card-title{margin-top:9px;color:var(--theme-ink);font-size:19px;font-weight:650;line-height:1.4}.card-description{max-width:340px;margin-top:9px;color:var(--theme-muted);font-size:12px;line-height:1.8}.card-action{display:flex;align-items:center;justify-content:space-between;margin:0 21px;padding:15px 2px;border-top:1px solid var(--theme-line);color:var(--theme-dark);font-size:12px;font-weight:600}.card-action .el-icon{font-size:16px;transition:transform 220ms ease}.agent-card:hover .card-action .el-icon{transform:translateX(4px)}
.directory-foot{display:flex;align-items:center;gap:10px;margin-top:25px;color:var(--theme-muted);font-size:11px}.foot-icon{width:26px;height:26px;display:grid;place-items:center;border:1px solid var(--theme-line);border-radius:8px;color:var(--theme-primary)}.online,.workbench-online{display:inline-flex;align-items:center;gap:7px;margin-left:auto;color:var(--status-success);font-size:11px}.online i,.workbench-online i{width:7px;height:7px;border-radius:50%;background:#4c9c70;box-shadow:0 0 0 4px #4c9c701a}.loading,.empty,.notice{min-height:220px;display:flex;align-items:center;justify-content:center;gap:12px;border:1px solid var(--theme-line);border-radius:15px;background:var(--el-bg-color);color:var(--theme-muted)}.notice button{border:0;background:none;color:var(--theme-dark);cursor:pointer}.spinner{width:22px;height:22px;border:2px solid var(--theme-line);border-top-color:var(--theme-primary);border-radius:50%;animation:spin 850ms linear infinite}
.workbench-head{min-height:58px;margin:0 auto 15px;display:flex;align-items:center;gap:23px}.back{min-height:38px;display:inline-flex;align-items:center;gap:8px;padding:0 12px;border:1px solid var(--theme-line);border-radius:9px;background:var(--el-bg-color);color:var(--theme-text);font:inherit;font-size:12px;cursor:pointer;transition:background-color 180ms ease,border-color 180ms ease}.back:hover{border-color:var(--theme-border);background:var(--theme-bg)}.workbench-agent{display:flex;align-items:center;gap:11px}.workbench-icon{width:38px;height:38px;display:grid;place-items:center;border:1px solid var(--theme-line);border-radius:11px;background:var(--theme-soft);color:var(--theme-dark);font-size:18px}.workbench-agent small{color:var(--theme-muted);font-size:9px;letter-spacing:.12em}.workbench-agent h1{margin:2px 0 0;color:var(--theme-ink);font-size:17px;font-weight:650}.workbench-online{margin-left:auto}.workbench :deep(.qa-container){max-width:none;margin:0}.workbench :deep(.research-workspace .qa-workspace){min-height:min(760px,calc(100vh - 220px))}
.agent-art{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform 700ms cubic-bezier(.22,1,.36,1),filter 350ms ease}.agent-card:hover .agent-art{transform:scale(1.055);filter:saturate(1.05)}.art-shade{position:absolute;inset:45% 0 0;background:linear-gradient(transparent,rgba(11, 20, 26, .47))}.art-label{position:absolute;right:15px;bottom:13px;color:#fff;font-size:9px;font-weight:650;letter-spacing:.13em;text-shadow:0 1px 8px rgba(0, 0, 0, .8)}
@keyframes enter{from{opacity:0;transform:translateY(7px) scale(.99)}to{opacity:1;transform:none}}@keyframes card-enter{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}@keyframes spin{to{transform:rotate(360deg)}}
/* Keep the agent composer visible while the message list scrolls inside the viewport. */
.agent-page:has(.workbench){height:calc(100dvh - 80px);min-height:0;box-sizing:border-box;padding:10px clamp(10px,2vw,28px);overflow:hidden}
.workbench{height:100%;min-height:0;max-width:none;display:flex;flex-direction:column;animation:enter 360ms cubic-bezier(.22,1,.36,1) both}
.workbench-head{flex:none;min-height:48px;margin:0 auto 9px;width:100%;max-width:1720px}
.workbench :deep(.qa-container){flex:1;min-height:0;height:calc(100% - 57px);display:flex;flex-direction:column}
.workbench :deep(.qa-workspace){height:100%;min-height:0!important;flex:1}
.workbench :deep(.qa-main){min-height:0;overflow:hidden}
.workbench :deep(.chat-area),.workbench :deep(.messages){min-height:0}
.workbench :deep(.messages){overscroll-behavior:contain;scrollbar-gutter:stable}
.workbench :deep(.message){width:100%;max-width:1120px}
.workbench :deep(.message-content){width:100%;max-width:none}
@media(max-width:700px){.agent-page:has(.workbench){height:calc(100dvh - 80px);padding:6px 7px env(safe-area-inset-bottom,6px)}.workbench-head{min-height:42px;margin-bottom:5px;flex-wrap:nowrap}.workbench :deep(.qa-container){height:calc(100% - 47px)}.workbench :deep(.qa-main){padding:7px}.workbench :deep(.message){max-width:none}}
@media(max-width:900px){.agent-grid{gap:12px}.agent-card{min-height:360px}.card-copy{padding:17px}.card-action{margin-inline:17px}}
@media(max-width:680px){.agent-page{min-height:calc(100vh - 64px);padding:17px 12px 28px}.directory-head{align-items:flex-start;margin-bottom:22px}.directory-head h1{font-size:29px}.directory-head p{max-width:290px;font-size:12px}.count{gap:5px;flex-direction:column;align-items:flex-end}.count b{font-size:26px}.count span{font-size:10px}.agent-grid{grid-template-columns:1fr;gap:11px}.agent-card{min-height:0;display:grid;grid-template-columns:112px minmax(0,1fr);grid-template-rows:auto 1fr}.visual{height:100%;min-height:144px;grid-row:1/3}.card-index{top:10px;left:10px}.card-copy{padding:20px 13px 8px}.card-title{margin-top:5px;font-size:16px}.card-description{margin-top:6px;font-size:11px;line-height:1.55}.card-action{grid-column:2;margin:0 13px;padding:10px 0;font-size:11px}.directory-foot{margin-top:18px}.workbench-head{gap:10px;flex-wrap:wrap;margin-bottom:8px}.back{min-height:36px;padding:0 9px;font-size:11px}.workbench-agent{gap:8px}.workbench-icon{width:34px;height:34px}.workbench-agent h1{max-width:175px;font-size:14px}.workbench-online{font-size:10px}.workbench :deep(.research-workspace .qa-workspace){min-height:65vh}}
@media(prefers-reduced-motion:reduce){.directory,.workbench,.agent-card{animation:reduced-fade 160ms ease both}.agent-card,.agent-art,.core,.card-action .el-icon,.back{transition:opacity 160ms ease,color 160ms ease,border-color 160ms ease,background-color 160ms ease;transform:none}.agent-card:hover,.agent-card:hover .agent-art,.agent-card:hover .core,.agent-card:hover .card-action .el-icon{transform:none}.spinner{animation:none}@keyframes reduced-fade{from{opacity:.82}to{opacity:1}}}
</style>
