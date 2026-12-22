import { TIER, UI, comparisonLine, headlineOneLine } from './copy'
import { MONO, SANS, paintPyramid, pyramidLayout, tierRange } from './pyramid'
import type { Lang } from './questions'
import { RANK, TIER_LADDER, formatPct, type Result, type TierId } from './scoring'

const W = 1200
const H = 630
const C = { bg: '#0d060b', ink: '#ffffff', soft: '#d6ced3', accent: '#ff488b' }

async function loadFonts(sample: string, preview: boolean) {
  if (!document.fonts && !preview) return
  const wanted = [`500 80px "Instrument Sans"`, `400 20px "Instrument Sans"`, `500 40px "Noto Sans TC"`, `400 20px "Noto Sans TC"`, `400 16px "DM Mono"`, `500 20px "DM Mono"`]
  if (preview) {
    const faces = await Promise.all(wanted.map((font) => document.fonts.load(font, sample)))
    if (faces.some((matches) => !matches.length)) throw new Error('Missing preview web fonts')
    await document.fonts.ready
    return
  }
  const all = Promise.all(wanted.map((f) => document.fonts.load(f, sample).catch(() => [])))
  // Never block the download on a slow font request: fall back to system faces after 2.5 s.
  await Promise.race([all, new Promise((r) => setTimeout(r, 2500))])
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  // Break between words for Latin text and between characters for Chinese.
  const tokens = text.match(/[　-鿿＀-￯]|[^\s　-鿿＀-￯]+\s*/g) ?? [text]
  const lines: string[] = []
  let line = ''
  for (const tok of tokens) {
    if (line && ctx.measureText((line + tok).trimEnd()).width > maxWidth) {
      lines.push(line.trimEnd())
      line = tok
    } else line += tok
  }
  if (line.trim()) lines.push(line.trimEnd())
  return lines
}

function pill(ctx: CanvasRenderingContext2D, x: number, y: number, text: string, color: string, border: string): number {
  ctx.font = `500 18px ${SANS}`
  const w = ctx.measureText(text).width + 30
  ctx.beginPath()
  ctx.roundRect(x + 0.5, y + 0.5, w, 36, 18)
  ctx.strokeStyle = border
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.fillStyle = color
  ctx.fillText(text, x + 15, y + 25)
  return w
}

export function renderCard(result: Result, lang: Lang, host: string) {
  return drawCard(result.tier, lang, host, result.topPct)
}

// Link previews disclose only the tier, and the home page's (tier null) asks the question instead.
// Personal downloads include the exact estimate.
export async function drawCard(tier: TierId | null, lang: Lang, host: string, pct?: number) {
  const preview = pct === undefined
  const scale = preview ? 1 : 2
  const stamp = preview ? '' : `${UI.estimate[lang]}  ${new Date().toLocaleDateString('sv-SE')}`
  const hook = !tier ? UI.startMeta[lang] : preview ? UI.rankHook[lang] : headlineOneLine(lang)
  const names = TIER_LADDER.map(({ tier }) => TIER[tier].name[lang]).join('')
  const comparison = preview ? '' : comparisonLine(pct, lang)
  await loadFonts(comparison + host + stamp + hook + names + UI.title[lang] + UI.rank[lang] + UI.top[lang] + UI.you[lang] + UI.them[lang] + UI.previewHeadline[lang] + '≤>0123456789%', preview)

  const canvas = document.createElement('canvas')
  canvas.width = W * scale
  canvas.height = H * scale
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  ctx.fillStyle = C.bg
  ctx.fillRect(0, 0, W, H)

  const left = 40
  const column = 398
  ctx.fillStyle = C.accent
  ctx.beginPath()
  ctx.arc(left + 6, 51, 6, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = C.ink
  ctx.font = `500 25px ${SANS}`
  ctx.fillText(UI.title[lang], left + 23, 60)
  ctx.textAlign = 'right'
  ctx.fillStyle = C.soft
  ctx.font = `400 18px ${MONO}`
  ctx.fillText(stamp, W - left, 58)
  ctx.fillText(host, W - left, 599, 400)
  ctx.textAlign = 'left'

  if (tier) drawResult(ctx, tier, lang, left, column, pct)
  else {
    ctx.fillStyle = C.ink
    ctx.font = `500 ${lang === 'zh' ? 56 : 62}px ${SANS}`
    UI.previewHeadline[lang].split('\n').forEach((line, i) => ctx.fillText(line, left, 232 + i * 76, column))
  }
  ctx.fillStyle = C.soft
  if (comparison) {
    ctx.font = `400 23px ${SANS}`
    ctx.fillText(comparison, left, 486, column)
  }
  ctx.font = `500 ${preview && tier ? 30 : 23}px ${SANS}`
  ctx.fillText(hook, left, 599, 690)
  ctx.translate(450, 78)
  paintPyramid(ctx, pyramidLayout(710, 486, tier), lang, preview)
  return canvas
}

/** Rank, percentile and tier name. */
function drawResult(ctx: CanvasRenderingContext2D, tier: TierId, lang: Lang, left: number, column: number, pct?: number) {
  pill(ctx, left, 146, `${UI.rank[lang]} ${RANK[tier]}`, C.accent, C.accent)
  ctx.fillStyle = C.ink
  const value = pct ?? TIER_LADDER.find((row) => row.tier === tier)!.within
  const score = pct === undefined && value === 100 ? tierRange(tier) : `${UI.top[lang]} ${formatPct(value)}%`
  let size = 112
  do {
    ctx.font = `500 ${size--}px ${SANS}`
  } while (ctx.measureText(score).width > column && size > 40)
  ctx.fillText(score, left, 300, column)

  ctx.font = `500 40px ${SANS}`
  wrap(ctx, TIER[tier].name[lang], column).forEach((line, i) => ctx.fillText(line, left, 374 + i * 49, column))
}

export function downloadCanvas(canvas: HTMLCanvasElement, filename: string): Promise<void> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error('PNG export failed'))
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = filename
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 1000)
      resolve()
    }, 'image/png')
  })
}
