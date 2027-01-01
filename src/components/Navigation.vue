<template>
  <nav class="navbar" :lang="locale">
    <div class="nav-container">
      <div class="nav-brand">
        <router-link to="/" @click="mobileMenuOpen = false">
          <h1 class="logo">TCMSeek</h1>
          <p class="subtitle">{{ $t('home.hero.subtitle') }}</p>
        </router-link>
      </div>
      <button
        ref="mobileMenuToggle"
        type="button"
        class="mobile-menu-toggle"
        :aria-label="$t('nav.menu')"
        :aria-expanded="mobileMenuOpen"
        aria-controls="site-nav-menu"
        @click="mobileMenuOpen = !mobileMenuOpen"
        @keydown.esc="closeMobileMenu"
      >
        <el-icon aria-hidden="true"><Close v-if="mobileMenuOpen" /><Operation v-else /></el-icon>
      </button>
      <ul id="site-nav-menu" class="nav-menu" :class="{ 'mobile-menu-open': mobileMenuOpen }"
          @keydown.esc="closeMobileMenu">
        <li v-for="item in navItems" :key="item.path" class="nav-item">
          <router-link 
            :to="item.path" 
            class="nav-link"
            :class="{ active: isActive(item.path) }"
            @click="mobileMenuOpen = false"
          >
            {{ item.name }}
          </router-link>
        </li>
        <li class="nav-item">
          <!-- 工具下拉框 -->
          <el-dropdown ref="toolsMenu" @visible-change="trackMenu('tools', $event)" command="tool" trigger="click" popper-class="site-dropdown">
            <span class="nav-link tool-menu">
              <el-icon><Tools /></el-icon>
              <span class="tool-text">{{ $t('nav.tool') }}</span>
            </span>
            <template #dropdown> 
              <el-dropdown-menu> 
                <el-dropdown-item command="gotoMedicalCaseDB1"  @click="gotoMedicalCaseDB">
                  <img 
                    src="../assets/icon/读取数据库.svg"
                    style="width: 16px; height: 16px; margin-right: 8px; vertical-align: middle;"
                  >
                  {{ $t('nav.toolAction1') }}
                </el-dropdown-item>
                <el-dropdown-item command="gotoEnrichment"  @click="gotoEnrichment">
                  <el-icon class="tool-icon"><DataAnalysis /></el-icon>
                  {{ $t('nav.toolAction2') }}
                </el-dropdown-item>
                <el-dropdown-item command="gotoPpiHub" @click="gotoPpiHub">
                  <el-icon class="tool-icon"><Connection /></el-icon>
                  {{ $t('nav.toolAction3') }}
                </el-dropdown-item>
                <el-dropdown-item command="gotoTargetPrediction" @click="gotoTargetPrediction">
                  <el-icon class="tool-icon"><Aim /></el-icon>
                  {{ $t('nav.toolAction4') }}
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </li>
        <!-- 登录/用户菜单 -->
        <li class="nav-item">
          <el-dropdown ref="profileMenu" @visible-change="trackMenu('profile', $event)" v-if="isLoggedIn" @command="handleUserCommand" trigger="click" popper-class="site-dropdown">
            <span class="nav-link user-menu">
              <el-icon><Avatar /></el-icon>
              <span class="user-name">{{ currentUser.username || currentUser.account }}</span>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item disabled>
                  <div class="user-info">
                    <div class="user-account">{{ currentUser.account }}</div>
                    <div class="user-role">{{ currentUser.role || 'User' }}</div>
                  </div>
                </el-dropdown-item>
                <el-dropdown-item divided command="profile">
                  <el-icon><User /></el-icon>
                  {{ $t('nav.profile') }}
                </el-dropdown-item>
                <el-dropdown-item command="logout">
                  <el-icon><SwitchButton /></el-icon>
                  {{ $t('nav.logout') }}
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <router-link v-else to="/login" class="nav-link login-btn" @click="mobileMenuOpen = false">
            <el-icon><UserFilled /></el-icon>
            <span>{{ $t('nav.login') }}</span>
          </router-link>
        </li>
        <!-- 语言切换按钮 -->
        <li class="nav-item">
          <el-dropdown ref="languageMenu" @visible-change="trackMenu('language', $event)" @command="handleLanguageChange" trigger="click" popper-class="site-dropdown">
            <span class="nav-link language-selector">
              <el-icon><Position /></el-icon>
              <span class="language-text">{{ currentLanguageLabel }}</span>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <!-- <el-dropdown-item command="bilingual">中英双语</el-dropdown-item>
                <el-dropdown-item command="en-cn">English-Chinese</el-dropdown-item> -->
                <el-dropdown-item command="zh">中文</el-dropdown-item>
                <el-dropdown-item command="en">English</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </li>
      </ul>
      <ThemeSelector @open="mobileMenuOpen = false" />
    </div>
  </nav>
</template>
<script setup>
import { computed, ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import ThemeSelector from './ThemeSelector.vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Position, Avatar, User, SwitchButton, UserFilled, DataAnalysis, Connection, Aim, List, Close, Operation } from '@element-plus/icons-vue'
const route = useRoute()
const router = useRouter()
const { t, locale } = useI18n()
const mobileMenuOpen = ref(false)
const mobileMenuToggle = ref(null)
const closeMobileMenu = (event) => {
  if (!mobileMenuOpen.value || !mobileMenuToggle.value?.getClientRects().length) return
  event.stopPropagation()
  mobileMenuOpen.value = false
  mobileMenuToggle.value.focus()
}
const currentLanguage = ref(localStorage.getItem('tcmseek-language') || 'bilingual')
// 用户登录状态
const isLoggedIn = ref(false)
const currentUser = ref({})
const navItems = computed(() => [
  { name: t('nav.home'), path: '/' },
  { name: t('nav.model'), path: '/model' },
  { name: t('nav.agent'), path: '/agent' },
  { name: t('nav.structure'), path: '/structure' },
  { name: t('nav.knowledgeGraph'), path: '/knowledge-graph' },
  { name: t('nav.medicine'), path: '/medicine' },
  { name: t('nav.help'), path: '/help' }
])
const currentLanguageLabel = computed(() => {
  const labels = {
    'bilingual': t('languageLabels.bilingual'),
    'en-cn': t('languageLabels.en-cn'),
    'zh': t('languageLabels.zh'),
    'en': t('languageLabels.en')
  }
  return labels[currentLanguage.value] || t('languageLabels.bilingual')
})
// 检查登录状态
const checkLoginStatus = () => {
  const loginUser = localStorage.getItem('loginUser')
  if (loginUser) {
    try {
      currentUser.value = JSON.parse(loginUser)
      isLoggedIn.value = true
    } catch (error) {
      console.error('Failed to parse user information:', error)
      isLoggedIn.value = false
    }
  } else {
    isLoggedIn.value = false
  }
}
//gotoMedicalCaseDB
const gotoMedicalCaseDB = async () => {
  router.push('/medical-case-show')
}
const gotoEnrichment = () => {
  router.push('/enrichment-analysis')
}
const gotoPpiHub = () => {
  router.push('/ppi-hub-proteins')
}
const gotoTargetPrediction = () => {
  router.push('/target-prediction')
}
const gotoTargetPredictionJobs = () => {
  router.push('/target-prediction/jobs')
}
// 处理用户菜单命令
const handleUserCommand = async (command) => {
  if (command === 'logout') {
    try {
      await ElMessageBox.confirm(
        t('nav.logoutConfirm'),
        t('nav.logoutTitle'),
        {
          confirmButtonText: t('nav.confirmLogout'),
          cancelButtonText: t('nav.cancel'),
          type: 'warning'
        }
      )
      // 使用 auth 工具清除登录信息
      const { clearUser } = await import('@/utils/auth')
      clearUser()
      isLoggedIn.value = false
      currentUser.value = {}
      ElMessage.success(t('nav.logoutSuccess'))
      // 跳转到首页
      if (route.path !== '/') {
        router.push('/')
      }
    } catch (error) {
      // 用户取消登出
      console.log('Cancel Logout')
    }
  } else if (command === 'profile') {
    ElMessage.info(t('nav.profileTip'))
    // 可以添加跳转到个人中心的逻辑
    // router.push('/profile')
  }else if (command === 'gotoMedicalCaseDB') {
    router.push('/medical-case-show')
  }
}
const handleLanguageChange = (command) => {
  currentLanguage.value = command
  localStorage.setItem('tcmseek-language', command)
  // 切换 i18n locale
  if (command === 'en' || command === 'en-cn') {
    locale.value = 'en'
  } else {
    locale.value = 'zh'
  }
}
const isActive = (path) => {
  if (path === '/') {
    return route.path === '/'
  }
  return route.path.startsWith(path)
}
// Escape can arrive during the enter transition, before focus reaches the dropdown.
const toolsMenu = ref(null)
const profileMenu = ref(null)
const languageMenu = ref(null)
const menus = { tools: toolsMenu, profile: profileMenu, language: languageMenu }
let openMenu = ''
function trackMenu(name, visible) {
  if (visible) openMenu = name
  else if (openMenu === name) openMenu = ''
}
function onMenuEscape(event) {
  if (event.key !== 'Escape' || !openMenu) return
  const menu = menus[openMenu]?.value
  if (!menu) return
  event.stopPropagation()
  menu.handleClose()
  menu.$el.querySelector('.nav-link')?.focus({ preventScroll: true })
}
onBeforeUnmount(() => document.removeEventListener('keydown', onMenuEscape, true))

onMounted(() => {
  document.addEventListener('keydown', onMenuEscape, true)
  checkLoginStatus()
})
// 监听路由变化，自动刷新登录状态
// 当用户登录成功后跳转页面时，导航栏会自动更新
watch(() => route.fullPath, () => {
  mobileMenuOpen.value = false
})
watch(() => route.path, () => {
  checkLoginStatus()
}, { immediate: false })
</script>
<style scoped>
.navbar {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  background: var(--el-bg-color);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
  z-index: 1000;
}
.nav-container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0 20px;
  display: flex;
  gap: 8px;
  align-items: center;
  height: 80px;
}
.nav-brand {
  margin-right: auto;
  min-width: 130px;
}
.nav-brand a {
  text-decoration: none;
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.logo {
  font-size: 28px;
  font-weight: 700;
  background: var(--theme-logo);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0;
}
.subtitle {
  font-size: 12px;
  color: var(--el-text-color-regular);
  margin: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.navbar[lang="en"] .subtitle {
  font-size: 11px;
  line-height: 1.3;
  white-space: normal;
  text-wrap: balance;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}
.nav-menu {
  display: flex;
  list-style: none;
  align-items: center;
  gap: clamp(3px, 1.5vw - 13px, 8px);
}
.nav-item {
  margin: 0;
}
.nav-link {
  display: flex;
  align-items: center;
  padding: 12px clamp(12px, 4vw - 32px, 24px);
  white-space: nowrap;
  text-decoration: none;
  color: var(--el-text-color-primary);
  border-radius: 8px;
  transition: opacity 160ms ease, transform 240ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms ease, color 160ms ease, background-color 160ms ease, border-color 160ms ease;
  font-weight: 500;
  font-size: 16px;
}
.nav-link:hover {
  background: var(--theme-bg);
  color: var(--theme-primary);
  transform: translateY(-2px);
}
.nav-link.active {
  background: var(--theme-gradient);
  color: white;
  box-shadow: 0 4px 12px var(--theme-shadow);
}
.language-selector {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  user-select: none;
}
.tool-icon {
  margin-right: 8px;
}
.language-text {
  font-size: 14px;
}
.user-menu {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  user-select: none;
}
.user-name {
  max-width: 100px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 500;
}
.user-info {
  padding: 5px 0;
  text-align: center;
}
.user-account {
  font-size: 14px;
  font-weight: 600;
  color: var(--el-text-color-primary);
  margin-bottom: 4px;
}
.user-role {
  font-size: 12px;
  color: var(--theme-muted);
  text-transform: capitalize;
}
.login-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--theme-gradient);
  color: white !important;
  padding: 10px 20px;
  font-weight: 600;
  box-shadow: 0 2px 8px var(--theme-shadow);
}
.login-btn:hover {
  background: var(--theme-gradient);
  color: white !important;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(var(--theme-rgb), 0.4);
}
.login-btn.active {
  background: var(--theme-gradient);
  color: white;
  box-shadow: 0 4px 12px rgba(var(--theme-rgb), 0.4);
}
.mobile-menu-toggle {
  display: none;
}

@media (min-width: 1101px) {
  .navbar[lang="en"] .nav-link {
    padding-inline: clamp(6px, 3vw - 27px, 14px);
    font-size: 14px;
  }
}

@media (max-width: 1100px) {
  .nav-container {
    gap: 12px;
    padding: 0 16px;
  }
  .nav-brand {
    min-width: 0;
  }
  .mobile-menu-toggle {
    display: grid;
    place-items: center;
    flex: 0 0 44px;
    height: 44px;
    border: 1px solid var(--theme-line);
    border-radius: 8px;
    background: var(--theme-bg);
    color: var(--theme-dark);
    font-size: 22px;
    cursor: pointer;
  }
  .nav-menu {
    display: none;
    position: absolute;
    inset: 100% 0 auto;
    flex-direction: column;
    align-items: stretch;
    gap: 4px;
    padding: 8px 16px 12px;
    max-height: calc(100vh - 80px);
    max-height: calc(100dvh - 80px);
    overflow-y: auto;
    overscroll-behavior: contain;
    background: var(--el-bg-color);
    box-shadow: 0 6px 12px rgba(0, 0, 0, 0.12);
  }
  .nav-menu.mobile-menu-open {
    display: flex;
  }
  .nav-menu :deep(.el-dropdown) {
    display: flex;
  }
  .nav-link {
    width: 100%;
    min-height: 44px;
    padding: 8px 12px;
    font-size: 14px;
    white-space: normal;
    overflow-wrap: anywhere;
  }
}
</style>
