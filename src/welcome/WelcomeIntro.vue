<template>
  <div ref="stage" class="welcome-intro" role="dialog" aria-modal="true" aria-label="Welcome to TCMSeek · 本草有知，医道无界">
    <div ref="wash" class="ink-wash"></div>
    <svg ref="script" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="welcome-ink" gradientUnits="userSpaceOnUse" x1="8" x2="1284" y1="0" y2="0">
          <stop stop-color="#ff8075"/>
          <stop offset=".19" stop-color="#ffb574"/>
          <stop offset=".36" stop-color="#f8df92"/>
          <stop offset=".59" stop-color="#a5e8bf"/>
          <stop offset=".86" stop-color="#76e3da"/>
          <stop offset="1" stop-color="#82efe1"/>
        </linearGradient>
        <filter id="welcome-satin" color-interpolation-filters="sRGB" x="-20%" y="-30%" width="140%" height="160%">
          <feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="relief"/>
          <feSpecularLighting in="relief" surfaceScale="5" specularConstant=".62" specularExponent="16" lighting-color="#fffef7" result="sheen">
            <feDistantLight azimuth="238" elevation="51"/>
          </feSpecularLighting>
          <feComposite in="sheen" in2="SourceAlpha" operator="in" result="glaze"/>
          <feDropShadow in="SourceGraphic" dx="0" dy="1.6" stdDeviation="1.6" flood-color="#010e11" flood-opacity=".4"/>
          <feMerge><feMergeNode/><feMergeNode in="glaze"/></feMerge>
        </filter>
      </defs>
      <g data-word="greeting" fill="url(#welcome-ink)"></g>
      <g data-word="signature" fill="url(#welcome-ink)"></g>
    </svg>
    <p ref="motto" class="motto" lang="zh-CN" aria-hidden="true">本草有知，医道无界</p>
    <canvas ref="canvas" aria-hidden="true"></canvas>
    <button class="skip" type="button" aria-keyshortcuts="Escape" @click="finish">
      <span>{{ $t('theme.welcome.skip') }}</span>
    </button>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { createLettering, progress } from './lettering.js'
import { compose, measure, reveal } from './scene.js'
import { drawLight } from './light.js'
import { markWelcomePlayed } from './playback.js'

const props = defineProps({ preview: Boolean })
const emit = defineEmits(['finish'])
const route = useRoute()
const stage = ref(null)
const wash = ref(null)
const script = ref(null)
const motto = ref(null)
const canvas = ref(null)
const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)')
const root = document.documentElement
const duration = 3800
let ctx, write, scene, width, height, start, frame, elapsed

function resize() {
  width = stage.value.clientWidth
  height = stage.value.clientHeight
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.value.width = Math.round(width * dpr)
  canvas.value.height = Math.round(height * dpr)
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  scene = null
  render(elapsed)
}

function render(time) {
  // 等首次布局、字体及首页自身入场效果稳定后再量一次；不在每帧读取布局。
  if (!scene || (elapsed < 2800 && time >= 2800)) scene = measure(document, width, height)
  elapsed = time
  const layout = compose(width, height, time, scene.title)
  const pen = write(time, layout, scene.color)
  const appear = progress(time, 2260, 2620)
  const fade = progress(time, 2900, 3160)
  const text = motto.value.style
  text.fontSize = `${layout.size}px`
  text.top = `${layout.mottoY}px`
  text.opacity = appear * (1 - fade)
  text.filter = `blur(${(1 - appear + fade) * 5}px)`
  text.transform = `translate(-50%, ${6 * (1 - appear - fade)}px)`
  drawLight(ctx, time, pen, scene, width, height)

  // 由知识核心透出当前主题，随后才露出导航和首屏其余部分。
  const bloom = progress(time, 3140, 3560)
  const { x, y } = scene.hub
  wash.value.style.maskImage = bloom ? `radial-gradient(circle at ${x}px ${y}px, rgb(0 0 0 / ${1 - bloom * .63}), black ${bloom * width * .55}px)` : 'none'
  wash.value.style.opacity = 1 - progress(time, 3300, 3680)
  if (time > 3100) reveal(root, scene.cards, time)
}

function finish() {
  emit('finish')
}

function onKey(event) {
  if (event.key === 'Escape') finish()
}

function tick(now) {
  const time = now - start
  if (time >= duration) return finish()
  try {
    render(time)
    frame = requestAnimationFrame(tick)
  } catch (error) {
    // 绘制异常不能让首页停在不可交互的状态。
    console.warn('Welcome animation stopped', error)
    finish()
  }
}

watch(() => route.fullPath, finish)
onMounted(() => {
  try {
    ctx = canvas.value.getContext('2d')
    if (!ctx || motion?.matches) return finish()
    // 锁定滚动前预留原滚动条宽度，保证卡片与导航在收尾时不会横跳。
    root.style.setProperty('--ink-gutter', `${window.innerWidth - root.clientWidth}px`)
    root.classList.add('is-welcoming')
    write = createLettering(script.value)
    // 开发预览可用 welcome.html?at=2.78 定格，不改变正式首页的播放记录。
    const at = import.meta.env.DEV && props.preview
      ? Number.parseFloat(new URLSearchParams(location.search).get('at')) * 1000 : NaN
    const still = at >= 0 && at < duration
    elapsed = still ? at : 0
    resize()
    window.addEventListener('resize', resize)
    window.addEventListener('keydown', onKey)
    window.addEventListener('pagehide', finish)
    motion?.addEventListener?.('change', finish)
    if (!props.preview) markWelcomePlayed()
    if (!still) {
      start = performance.now()
      frame = requestAnimationFrame(tick)
    }
  } catch (error) {
    console.warn('Welcome animation unavailable', error)
    finish()
  }
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  window.removeEventListener('resize', resize)
  window.removeEventListener('keydown', onKey)
  window.removeEventListener('pagehide', finish)
  motion?.removeEventListener?.('change', finish)
  root.classList.remove('is-welcoming')
  for (const name of ['orb', 'page', 'copy', 'title', 'notice', 'gutter']) root.style.removeProperty(`--ink-${name}`)
  scene?.cards.forEach(card => card.style.removeProperty('--ink-card'))
})
</script>

<style scoped src="./welcome.css"></style>
<style src="./reveal.css"></style>
