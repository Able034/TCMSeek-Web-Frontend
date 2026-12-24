<template>
  <div id="app">
    <LanguageSelector />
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
        <p>{{ $t('footer.description') }}</p>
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
</template>

<script setup>
import { onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from 'vue-router'
import Navigation from './components/Navigation.vue'
import LanguageSelector from './components/LanguageSelector.vue'
import { startTimers, stopTimers, getUser } from './utils/auth'

const route = useRoute()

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
  background: linear-gradient(135deg, #1a5f4a 0%, #2d8659 100%);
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

.footer-content p:last-child {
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



