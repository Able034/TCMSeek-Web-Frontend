import { mix, progress } from './lettering.js'

// 横屏保持同一行笔迹；竖屏在单词之间换行而非压扁字形。
export function compose(width, height, time, title) {
  const stacked = width <= 968 && height > width * (width < 780 ? .86 : 1.1)
  const scale = stacked ? Math.min(width * .86 / 640, height / 525) : Math.min(width * .8 / 1284, height / 475, 1.32)
  const center = height * .475
  const size = Math.min(width * .047, height * .049, 30, Math.max(17, scale * 32))
  const gap = Math.max(size * 1.5, 44 * scale)
  const y = center - ((stacked ? 270 : 110) * scale + gap + size) / 2
  const x = (width - 1284 * scale) / 2
  const helloScale = stacked ? scale * .89 : scale
  const a = progress(time, 2920, 3550)
  const s = mix(scale, title.width / 637, a)
  const sx = stacked ? width / 2 : x + 962 * scale
  const sy = y + (stacked ? 217 : 62) * scale
  return {
    greeting: { x: stacked ? width / 2 - 310 * helloScale : x, y, scale: helloScale },
    signature: {
      x: mix(sx, title.x, a) - 962 * s,
      y: mix(sy, title.y, a) - 62 * s - 16 * Math.sin(Math.PI * a),
      scale: s
    },
    mottoY: sy + 55 * scale + gap,
    size
  }
}

function center(rect) {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, width: rect.width }
}

// 标题所在的 h1 占满整栏，用文字自身的矩形，而不是容器宽度来对齐。
export function measure(doc, width, height) {
  const heading = doc.querySelector('.home .hero-title')
  let title = { x: width * .22, y: height * .38, width: Math.min(280, .5 * width) }
  let color = '#123e48'
  if (heading) {
    const range = doc.createRange()
    range.selectNodeContents(heading)
    title = center(range.getBoundingClientRect())
    color = doc.defaultView.getComputedStyle(heading).color
  }
  const illustration = doc.querySelector('.home .hero-illustration')?.getBoundingClientRect()
  const cards = Array.from(doc.querySelectorAll('.home .floating-card'))
  const hasArt = illustration?.width > 0 && illustration.top < height
  const icon = doc.querySelector('.home .hero-buttons .btn-secondary .el-icon')?.getBoundingClientRect()
  const hub = hasArt ? center(illustration) : { x: width * .76, y: Math.min(height * .51, title.y + 62) }
  const destination = !hasArt && icon && icon.bottom < height ? center(icon) : hub
  const span = Math.min(width * .135, height * .12, hasArt ? 125 : 69)
  // 线性、仪表盘主题没有四张卡片；在插图内构图，不假设存在玻璃球。
  const nodes = hasArt && cards.length ? cards.map(el => center(el.getBoundingClientRect())) :
    [[-.94, -.74], [.87, -1.08], [-1.23, .65], [1, .38]].map(([x, y]) => ({ x: hub.x + x * span, y: hub.y + y * span }))
  return { title, color, hub, destination, nodes, cards }
}

export function reveal(root, cards, time) {
  const fade = (key, from, to, el = root) => el.style.setProperty(`--ink-${key}`, progress(time, from, to))
  fade('orb', 3110, 3630)
  fade('title', 3480, 3610)
  fade('page', 3340, 3740)
  fade('copy', 3440, 3790)
  fade('notice', 3660, 3800)
  cards.forEach((card, i) => fade('card', 3350 + i * 30, 3650 + i * 30, card))
}
