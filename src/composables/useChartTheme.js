import { watch } from 'vue'
import { util } from 'echarts'
import { useTheme } from './useTheme.js'

// Canvas 不继承 CSS 变量。仅更新已有组件的配色，不重新提交数据或覆盖图例选择、热图色阶。
export function useChartTheme() {
  const { currentTheme, isDark, visualStyle } = useTheme()
  const charts = new Map()

  function applyColors(option) {
    const styles = getComputedStyle(document.documentElement)
    const color = name => styles.getPropertyValue(name).trim()
    const text = color('--el-text-color-regular')
    const line = color('--el-border-color-light')
    const heading = color(isDark.value ? '--theme-light' : '--palette-deep')
    const axis = {
      nameTextStyle: { color: text },
      axisLabel: { color: text },
      axisLine: { lineStyle: { color: color('--el-text-color-secondary') } },
      splitLine: { lineStyle: { color: line } }
    }
    for (const item of [option.xAxis, option.yAxis].flat()) {
      if (item) util.merge(item, axis, true)
    }
    for (const key of ['title', 'legend', 'visualMap']) {
      if (option[key]) util.merge(option[key], { textStyle: { color: key === 'title' ? heading : text } }, true)
    }
    if (option.tooltip) {
      util.merge(option.tooltip, {
        backgroundColor: color('--el-bg-color-overlay'),
        borderColor: line,
        textStyle: { color: text }
      }, true)
    }
    return option
  }

  watch([currentTheme, isDark, visualStyle], () => {
    for (const [chart, patch] of charts) {
      if (!chart.isDisposed()) chart.setOption(applyColors(patch))
    }
  })

  function renderChart(chart, option) {
    for (const previous of charts.keys()) {
      if (previous.isDisposed()) charts.delete(previous)
    }
    // 仅保留组件结构；部分热图有左右两条 Y 轴。
    const patch = {}
    for (const key of ['title', 'legend', 'visualMap', 'tooltip', 'xAxis', 'yAxis']) {
      const section = option[key]
      if (section) patch[key] = Array.isArray(section) ? section.map(() => ({})) : {}
    }
    charts.set(chart, patch)
    chart.setOption(applyColors(option))
  }

  return { renderChart }
}
