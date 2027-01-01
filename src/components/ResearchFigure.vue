<template>
  <svg class="research-figure" viewBox="0 0 720 360" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="figure-spectrum" x1="0" y1="1" x2="1" y2="0">
        <stop stop-color="var(--figure-cool)" />
        <stop offset=".45" stop-color="var(--figure-main)" />
        <stop offset=".82" stop-color="var(--figure-warm)" />
        <stop offset="1" stop-color="var(--figure-main)" />
      </linearGradient>
      <pattern id="figure-grid" width="24" height="24" patternUnits="userSpaceOnUse">
        <circle cx="1" cy="1" r=".95" fill="currentColor" opacity=".25" />
      </pattern>
    </defs>
    <rect width="720" height="360" fill="url(#figure-grid)" />
    <g fill="none" stroke="url(#figure-spectrum)" stroke-width="1.15">
      <path v-for="(line, i) in lines" :key="i" :d="line" :opacity="i % 8 === 0 ? 1 : .63" />
    </g>
    <g v-for="(point, i) in markers" :key="i" :transform="`translate(${point})`">
      <circle r="8" fill="var(--figure-main)" opacity=".13" />
      <circle r="3.8" fill="var(--figure-main)" stroke="var(--el-bg-color)" stroke-width="1.6" />
    </g>
  </svg>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({ variant: { type: String, default: 'helix' } })

// Sample a family of curves in the same coordinate space for the mesh and its points.
function sample(u, v) {
  const angle = u * 2 * Math.PI
  let x, y
  if (props.variant === 'orbit') {
    const twist = 3 * angle + v * 1.9
    const radius = 144 + 38 * Math.cos(twist)
    x = 404 + radius * Math.cos(angle) * 1.34
    y = 180 + radius * Math.sin(angle) * .72 + 42 * Math.sin(twist) - (x - 404) * .19
  } else if (props.variant === 'wave') {
    x = u * 760 - 20
    y = 170 + (Math.sin(angle * 1.2 + v * 1.55) * 75 + Math.sin(angle * 2.2 + .7 - v) * 44) + v * 39
  } else {
    const twist = angle * 1.57 + v * 2.55
    x = u * 770 - 22 + 28 * Math.sin(twist)
    y = 284 - 191 * u + 85 * Math.cos(twist) + 18 * Math.sin(angle * 1.5)
  }
  return `${x.toFixed(1)},${y.toFixed(1)}`
}

const lines = computed(() => Array.from({ length: 49 }, (_, i) => {
  const points = Array.from({ length: 121 }, (_, j) => sample(j / 120, (i - 24) / 24))
  return `M${points.join(' ')}`
}))
const markers = computed(() => [0.13, 0.28, 0.41, 0.55, 0.66, 0.78, 0.91].map((u, i) => sample(u, i % 2 ? -1 : 1)))
</script>

<style scoped>
.research-figure {
  --figure-main: var(--theme-primary);
  --figure-cool: color-mix(in srgb, var(--theme-primary) 25%, #6266ef);
  --figure-warm: color-mix(in srgb, var(--theme-primary) 24%, #19c7c1);
  color: var(--theme-primary);
  background:
    radial-gradient(ellipse at 68% 62%, color-mix(in srgb, var(--figure-cool) 14%, transparent), transparent 58%),
    radial-gradient(ellipse at 42% 26%, color-mix(in srgb, var(--figure-warm) 18%, transparent), transparent 64%);
}
</style>
