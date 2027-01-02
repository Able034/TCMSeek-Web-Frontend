import { mix, progress } from './lettering.js'

const between = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) })
const curve = (a, b, c, t) => between(between(a, b, t), between(b, c, t), t)

// 将二次曲线截到 t，发光节点和连线共用同一终点。
function branch(ctx, a, b, c, t, width, color) {
  const handle = between(a, b, t)
  const point = curve(a, b, c, t)
  ctx.beginPath()
  ctx.moveTo(a.x, a.y)
  ctx.quadraticCurveTo(handle.x, handle.y, point.x, point.y)
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.stroke()
  return point
}

function dot(ctx, point, radius, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2)
  ctx.fill()
}

function glow(ctx, point, radius, color) {
  const light = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius)
  light.addColorStop(0, color)
  light.addColorStop(.26, `${color}6b`)
  light.addColorStop(1, `${color}00`)
  dot(ctx, point, radius, light)
}

function nib(ctx, point, size, color) {
  glow(ctx, point, size * 6.4, color)
  dot(ctx, point, size * 1.4, `${color}94`)
  dot(ctx, point, size, '#fffef4')
}

// 用两条弧和一条中脉短暂勾出本草叶形，再把叶尖交给卡片。
function leaf(ctx, origin, end, t) {
  const dx = end.x - origin.x, dy = end.y - origin.y
  const mid = between(origin, end, .5)
  for (const side of [-1, 1]) {
    const b = { x: mid.x + side * dy * .34, y: mid.y - side * dx * .34 }
    branch(ctx, origin, b, end, t, 1.1, '#a8ffe7a6')
    for (const k of [.37, .57, .74]) {
      if (t > k) {
        const a = between(origin, end, k - .21)
        const c = curve(origin, b, end, k)
        branch(ctx, a, between(a, c, .5), c, progress(t, k, k + .16), .9, '#b0fbe384')
      }
    }
  }
}

export function drawLight(ctx, time, pen, scene, width, height) {
  ctx.clearRect(0, 0, width, height)
  const unit = Math.max(.71, Math.min(1.35, width / 1280))
  const fly = progress(time, 2880, 3160)
  if (!fly) {
    ctx.globalAlpha = progress(time, 0, 215) * pen.pressure
    nib(ctx, pen, unit * (3.2 + .85 * Math.sin(Math.PI * progress(time, 0, 370))), pen.color)
    return
  }
  const { hub, destination, nodes } = scene
  const gather = progress(time, 3380, 3650)
  const heart = between(hub, destination, gather)
  ctx.globalAlpha = (1 - progress(time, 3340, 3720)) * .38
  glow(ctx, heart, Math.min(width * .28, 290) * fly, '#6ef1d9')
  ctx.globalAlpha = 1 - progress(time, 3130, 3420)
  const bend = { x: pen.x + width * .102, y: Math.min(hub.y, pen.y) - Math.min(98, height * .15) }
  const point = branch(ctx, pen, bend, hub, fly, 1.7 * unit, '#97f8debd')
  const grow = progress(time, 3090, 3380)
  if (grow) {
    const fade = 1 - progress(time, 3400, 3620)
    const tips = nodes.map((node, i) => {
      ctx.globalAlpha = fade * grow
      const end = between(node, destination, hub === destination ? 0 : gather)
      const t = progress(time, 3090 + i * 25, 3340 + i * 25)
      const mid = between(heart, end, .5)
      if (i === 1) leaf(ctx, heart, end, t)
      else mid.y += (i % 2 ? 1 : -1) * Math.abs(end.x - heart.x) * .21
      const tip = branch(ctx, heart, mid, end, t, 1.5 * unit, '#b5ffe6d9')
      if (t > .53 && i !== 1) dot(ctx, curve(heart, mid, end, .53), 2.25 * unit, '#d0ffec')
      nib(ctx, tip, unit * (2.6 + t * 2), i === 0 ? '#ffe2a8' : '#84f4db')
      return tip
    })
    ctx.globalAlpha = fade * progress(time, 3270, 3420)
    for (const [a, b] of [[0, 1], [0, 2], [1, 3]]) {
      if (tips[a] && tips[b]) branch(ctx, tips[a], between(tips[a], tips[b], .5), tips[b], 1, .9, '#9cefd496')
    }
  }
  ctx.globalAlpha = 1 - progress(time, 3490, 3690)
  nib(ctx, fly < 1 ? point : heart, (3.2 + grow * 3.6) * unit, '#8df9da')
}
