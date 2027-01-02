<template>
  <div id="app" :inert="welcoming">
    <CookieConsent :suspended="welcoming" />
    <Navigation />
    <main class="main-content">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
    <footer class="footer">
      <div class="footer-content">
        <p>{{ $t('footer.copyright') }}</p>
        <p class="footer-description">
          {{ $t('footer.description') }}
          <button type="button" class="privacy-link" @click="settingsOpen = true">
            {{ $t('consent.settings') }}
          </button>
        </p>
        <p v-if="route.name === 'Home'" class="beian-row">
          <a
            class="beian-link"
            href="https://beian.miit.gov.cn/#/Integrated/recordQuery"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img class="beian-icon" src="/ghs.png" alt="" />
            <span>粤ICP备20040757号</span>
          </a>
        </p>
      </div>
    </footer>
  </div>
  <WelcomeIntro v-if="welcoming" :preview="preview" @finish="welcoming = false" />
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import WelcomeIntro from './welcome/WelcomeIntro.vue'
import { shouldPlayWelcome } from './welcome/playback.js'
import { useTheme } from './composables/useTheme'
import Navigation from './components/Navigation.vue'
import CookieConsent from './components/CookieConsent.vue'
import { settingsOpen } from './composables/useConsent'
import { startTimers, stopTimers, getUser } from './utils/auth'

const route = useRoute()
const { welcomeMode } = useTheme()
const welcoming = ref(false)
const preview = import.meta.env.DEV && location.pathname === '/welcome.html'

// 每次文档启动只检查首个路由；站内返回首页不会重新触发。
useRouter().isReady().then(() => {
  if (route.name !== 'Home' || route.redirectedFrom) return
  welcoming.value = preview || shouldPlayWelcome({
    mode: welcomeMode.value,
    navigationType: performance.getEntriesByType?.('navigation')[0]?.type,
    reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  })
})

// 组件挂载时启动自动登出监控
onMounted(() => {
  const user = getUser()
  if (user && user.token) {
    startTimers()
  }
})

// 组件卸载时停止监控
onBeforeUnmount(() => {
  stopTimers()
})
</script>

<style scoped>
#app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-content {
  flex: 1;
  padding-top: 80px;
}

.main-content:has(.agent-page) { min-height: 0; }
.main-content:has(.agent-page) + .footer { display: none; }

.footer {
  background: var(--theme-gradient-reverse);
  color: white;
  padding: 30px 20px;
  text-align: center;
}

.footer-content p {
  margin: 8px 0;
}

.footer-content p:first-child {
  font-weight: 500;
  font-size: 16px;
}

.privacy-link {
  margin-inline-start: 10px;
  padding: 2px 0;
  background: transparent;
  border: 0;
  font: inherit;
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 3px;
  cursor: pointer;
}

.footer-description, .beian-row {
  font-size: 14px;
  opacity: 0.9;
}

.beian-row {
  margin-top: 14px;
}

.beian-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: inherit;
  font-size: 13px;
  opacity: 0.85;
  text-decoration: none;
}

.beian-icon {
  width: 20px;
  height: 20px;
  object-fit: contain;
}

.beian-link:hover {
  opacity: 1;
  text-decoration: underline;
}

/* 页面切换动画 */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>



