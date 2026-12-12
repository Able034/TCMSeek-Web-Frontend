const plainTextLink = /\[([^\[\]\r\n]+)\]\(data:text\/plain(?:;charset=utf-8)?(;base64)?,((?:[^()\r\n]|\([^()\r\n]*\))*)\)/gi

function textFileName(label) {
  const name = label.trim()
    .replace(/^(?:保存|下载|获取)\s*|^(?:save|download|get)\s+/i, '')
    .replace(/^[《「『【"']+|[》」』】"']+$/g, '')
    .trim()
  if (!/\.txt$/i.test(name)) return 'research.txt'
  const stem = name.slice(0, -4).replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim().slice(0, 180)
  return stem ? stem + '.txt' : 'research.txt'
}

export function extractResearchTextFiles(reply) {
  const files = []
  const utf8 = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
  const text = reply.replace(plainTextLink, (link, label, base64, content) => {
    try {
      const decoded = base64
        ? utf8.decode(Uint8Array.from(atob(content), (byte) => byte.charCodeAt(0)))
        : decodeURIComponent(content)
      files.push({ name: textFileName(label), text: decoded })
      return ''
    } catch {
      return link
    }
  })
  return { text, files }
}
