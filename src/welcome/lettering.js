// 每一行是一笔，时间单位为 ms。笔画间的空隙是提笔时间，不在纸上连直线。
// 两个词组共用一条基线 (y=110) 和一条渐变，窄屏只改变它们的排版。
const greeting = [
  [240, 533, `M12 45 C-1 16 67 7 62 22 C56 39 6 106 22 116
    C39 127 88 68 95 42 C100 24 87 28 86 49 C84 79 105 115 122 109
    C149 100 160 10 129 16`],
  [553, 800, `M148 88 C162 92 191 68 181 63 C170 56 137 87 148 103
    C159 119 186 99 202 78 C223 52 253 5 238 9 C220 13 181 95 198 107
    C209 116 225 94 235 82`],
  [816, 896, 'M267 70 C263 44 217 87 235 105 C247 117 271 100 283 83'],
  [905, 1132, `M309 66 C293 51 258 105 286 109 C304 112 325 72 309 65
    C298 60 303 94 333 78 C348 53 337 73 328 97 Q322 112 331 99
    C341 81 361 56 365 68 C367 76 349 104 357 98
    C367 88 387 56 391 69 C394 77 371 105 388 108 C397 110 407 99 412 90
    C433 91 456 65 444 63 C429 60 401 96 414 106 C426 116 449 100 457 89`],
  [1157, 1264, `M539 30 C523 56 486 111 511 110 C526 110 546 84 553 77`],
  [1279, 1351, `M583 66 C568 49 530 105 557 109 C579 112 599 69 583 65
    C568 62 585 99 612 78`],
  [1369, 1409, 'M482 62 C500 53 529 62 552 54']
]

const signature = [
  [1450, 1525, 'M645 44 C646 3 709 40 760 11'],
  [1536, 1611, 'M714 22 C698 49 688 110 664 112 C651 114 647 105 654 98'],
  [1630, 1760, 'M801 45 C840 6 785 0 751 51 C707 117 773 135 807 77'],
  [1771, 1951, `M817 109 C838 69 862 16 873 17 C884 18 849 104 863 106
    C873 107 926 12 941 15 C954 18 888 154 950 91`],
  [1972, 2128, `M1038 41 C1092 -2 977 9 975 44 C973 70 1055 62 1033 94
    C1010 127 938 110 978 85`],
  [2145, 2435, `M1040 86 C1058 99 1106 70 1089 62 C1077 57 1041 90 1054 104
    C1065 116 1086 103 1100 87 C1118 93 1150 66 1136 62
    C1124 57 1088 90 1101 104 C1113 116 1136 100 1152 80
    C1176 52 1223 6 1204 9 C1188 8 1158 69 1143 106
    C1148 99 1188 46 1201 65 C1209 79 1183 90 1167 87
    C1186 128 1235 117 1277 68`]
]

export function progress(time, start, end) {
  const t = Math.max(0, Math.min(1, (time - start) / (end - start)))
  return t * t * (3 - 2 * t)
}

export const mix = (a, b, t) => a + (b - a) * t
const pair = (x, y) => `${x.toFixed(2)},${y.toFixed(2)}`

// 沿 SVG 中线取样：下行加压、上行减压，按曲率分配时间，尖角处放慢。
function compileStroke(group, [start, end, d], flourish) {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', d)
  const length = path.getTotalLength()
  const count = Math.ceil(length / 1.6)
  const points = Array.from({ length: count + 1 }, (_, i) => path.getPointAtLength(length * i / count))
  const left = [], right = [], times = [], corners = []
  let duration = 0
  points.forEach((point, i) => {
    const prev = points[Math.max(0, i - 2)]
    const next = points[Math.min(count, i + 2)]
    const angle = Math.atan2(next.y - prev.y, next.x - prev.x)
    const dx = Math.cos(angle), dy = Math.sin(angle)
    const tip = progress(i, 0, 12) * progress(count - i, 0, flourish ? 65 : 12)
    const r = (6.35 + 1.4 * dy + .4 * Math.sin(i * .08)) * mix(flourish && i > count / 2 ? .22 : .62, 1, tip)
    point.r = r
    point.angle = angle
    left.push(pair(point.x + dy * r, point.y - dx * r))
    right.push(pair(point.x - dy * r, point.y + dx * r))
    if (i) {
      const turn = Math.acos(Math.cos(angle - points[i - 1].angle))
      duration += 1 + 5 * turn + .12 * dy
      // m、k 等急回锋处法线会翻转，补上圆形笔锋，避免外缘出现缺口。
      if (turn > .62) {
        const arc = `a${r},${r} 0 1 1 `
        corners.push({ i, d: `M${pair(point.x - r, point.y)}${arc}${2 * r},0${arc}${-2 * r},0Z` })
      }
    }
    times.push(duration)
  })
  path.removeAttribute('d')
  path.setAttribute('filter', 'url(#welcome-satin)')
  group.append(path)

  // 两侧轮廓沿同一条笔路逐步延伸，笔尖和圆头收口始终是同一个采样点。
  let last = -1
  const cap = r => `A${r},${r} 0 0 1 `
  function draw(time) {
    const t = Math.min(1, (time - start) / (end - start))
    const distance = duration * mix(t, progress(t, 0, 1), flourish ? .42 : .16)
    let i = Math.max(0, last)
    while (i > 0 && times[i] > distance) i--
    while (i < count && times[i] < distance) i++
    if (time < start) i = -1
    if (i !== last) {
      if (i < 0) path.removeAttribute('d')
      else {
        const outward = left.slice(0, i + 1).join(' ')
        const back = right.slice(0, i + 1).reverse().join('L')
        const joins = corners.filter(c => c.i <= i).map(c => c.d).join('')
        path.setAttribute('d', `M${outward}${cap(points[i].r)}${back}${cap(points[0].r)}${left[0]}Z${joins}`)
      }
      last = i
    }
    return points[i]
  }
  return { start, end, group, draw, first: points[0] }
}

export function createLettering(svg) {
  const hello = svg.querySelector('[data-word="greeting"]')
  const brand = svg.querySelector('[data-word="signature"]')
  const strokes = [
    ...greeting.map(s => compileStroke(hello, s)),
    ...signature.map((s, i) => compileStroke(brand, s, i === signature.length - 1))
  ]
  const gradient = svg.querySelector('#welcome-ink')
  const stops = Array.from(gradient.children, stop => {
    const color = stop.getAttribute('stop-color')
    const rgb = color.match(/\w\w/g).map(hex => parseInt(hex, 16))
    return { stop, color, rgb, offset: stop.offset.baseVal }
  })
  const from = gradient.x1.baseVal.value
  const to = gradient.x2.baseVal.value
  function tipColor(x) {
    const u = (x - from) / (to - from)
    const index = stops.findIndex(s => s.offset >= u)
    if (index < 1) return stops[index < 0 ? stops.length - 1 : 0].color
    const a = stops[index - 1], b = stops[index]
    const t = (u - a.offset) / (b.offset - a.offset)
    return '#' + a.rgb.map((v, i) => Math.round(mix(v, b.rgb[i], t)).toString(16).padStart(2, '0')).join('')
  }

  return function write(time, layout, color) {
    for (const group of [hello, brand]) {
      const { x, y, scale } = layout[group.dataset.word]
      group.setAttribute('transform', `translate(${x} ${y}) scale(${scale})`)
    }
    hello.style.opacity = 1 - progress(time, 2840, 3100)
    const dissolve = progress(time, 3480, 3610)
    brand.style.opacity = 1 - dissolve
    brand.style.filter = dissolve ? `blur(${dissolve * 4}px)` : 'none'
    const tone = progress(time, 3370, 3520)
    for (const { stop, color: ink } of stops) {
      stop.style.stopColor = tone ? `color-mix(in srgb, ${color} ${tone * 100}%, ${ink})` : ink
    }

    function project({ group }, p) {
      const { x, y, scale } = layout[group.dataset.word]
      return { x: x + scale * p.x, y: y + scale * p.y, inkX: p.x, pressure: 1 }
    }
    let pen = project(strokes[0], strokes[0].first)
    strokes.forEach((stroke, index) => {
      const point = stroke.draw(time)
      if (point) pen = project(stroke, point)
      else if (index && time >= strokes[index - 1].end) {
        const target = project(stroke, stroke.first)
        const lift = progress(time, strokes[index - 1].end, stroke.start)
        pen.x = mix(pen.x, target.x, lift)
        pen.y = mix(pen.y, target.y, lift) - 6 * Math.sin(lift * Math.PI)
        pen.inkX = mix(pen.inkX, target.inkX, lift)
        pen.pressure = 1 - .88 * Math.sin(lift * Math.PI)
      }
    })
    pen.color = tipColor(pen.inkX)
    return pen
  }
}
