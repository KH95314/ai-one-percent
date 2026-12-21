import { BAND_NAME, DIM_NAME, TIER, UI, headlineOneLine, timeLine } from './copy'
import { DIMS, type Lang } from './questions'
import { RANK, displacedQuarter, formatPct, logPosition, type Result } from './scoring'

const W = 1200
const H = 630
const C = { bg: '#0d060b', surface: '#1b0e17', ink: '#ffffff', soft: '#d6ced3', muted: '#9a8f97', line: 'rgba(255,255,255,0.13)', accent: '#ff488b' }
const SANS = '"Instrument Sans", "Noto Sans TC", "PingFang TC", sans-serif'
const MONO = '"DM Mono", "Noto Sans TC", monospace'

async function loadFonts(sample: string) {
  if (!document.fonts) return
  const wanted = [`500 80px "Instrument Sans"`, `400 20px "Instrument Sans"`, `500 40px "Noto Sans TC"`, `400 20px "Noto Sans TC"`, `400 16px "DM Mono"`]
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

function bar(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, value: number, color: string) {
  ctx.fillStyle = C.line
  ctx.beginPath()
  ctx.roundRect(x, y, w, 6, 3)
  ctx.fill()
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(x, y, Math.max(6, (w * value) / 100), 6, 3)
  ctx.fill()
}

/** Draws the shareable score card (1200 × 630, rendered at 2×) and returns the canvas. */
export async function renderCard(result: Result, lang: Lang, host: string): Promise<HTMLCanvasElement> {
  const pct = formatPct(result.topPct)
  const tier = TIER[result.tier].name[lang]
  // The card travels without the page around it, so it carries the page's two caveats itself.
  const time = UI.illustrative[lang] + timeLine(lang, result.months, displacedQuarter(result.months))
  const stamp = `${UI.estimate[lang]}  ${new Date().toLocaleDateString('sv-SE')}`
  await loadFonts(`${stamp}${UI.title[lang]}${UI.reportTitle[lang]}${tier}${time}${UI.top[lang]}${pct}%${headlineOneLine(lang)}`)

  const canvas = document.createElement('canvas')
  canvas.width = W * 2
  canvas.height = H * 2
  const ctx = canvas.getContext('2d')!
  ctx.scale(2, 2)
  ctx.textBaseline = 'alphabetic'

  ctx.fillStyle = C.bg
  ctx.fillRect(0, 0, W, H)

  const L = 72
  const R = W - 72

  // Header
  ctx.fillStyle = C.accent
  ctx.beginPath()
  ctx.arc(L + 6, 70, 6, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = C.ink
  ctx.font = `500 21px ${SANS}`
  ctx.fillText(UI.title[lang], L + 24, 77)
  ctx.textAlign = 'right'
  ctx.fillStyle = C.muted
  ctx.font = `400 17px ${MONO}`
  ctx.fillText(stamp, R, 77)
  ctx.textAlign = 'left'

  // The score
  const topWord = UI.top[lang]
  ctx.fillStyle = C.ink
  ctx.font = `500 44px ${SANS}`
  ctx.fillText(topWord, L, 262)
  const topW = ctx.measureText(topWord).width + 20
  let size = 190
  const fit = () => {
    ctx.font = `500 ${size}px ${SANS}`
    ctx.letterSpacing = `${(-0.036 * size).toFixed(1)}px`
  }
  fit()
  while (ctx.measureText(`${pct}%`).width > 540 && size > 90) {
    size -= 6
    fit()
  }
  ctx.fillText(`${pct}%`, L + topW, 262)
  ctx.letterSpacing = '0px'

  // Tier, pills, time displacement
  ctx.font = `500 46px ${SANS}`
  ctx.fillText(tier, L, 346)
  let px = L
  px += pill(ctx, px, 370, `${UI.rank[lang]} ${RANK[result.tier]}`, C.accent, C.accent) + 10
  pill(ctx, px, 370, BAND_NAME[result.band][lang], C.soft, 'rgba(255,255,255,0.24)')
  ctx.font = `400 21px ${SANS}`
  ctx.fillStyle = C.soft
  wrap(ctx, time, 590).slice(0, 2).forEach((ln, i) => ctx.fillText(ln, L, 448 + i * 30))

  // Dimension bars
  const bx = 770
  const bw = R - bx
  const spread = result.dims[result.strongest] > result.dims[result.weakest]
  DIMS.forEach((d, i) => {
    const y = 150 + i * 60
    const score = Math.round(result.dims[d])
    const weak = spread && d === result.weakest
    ctx.font = `400 19px ${SANS}`
    ctx.fillStyle = C.ink
    ctx.textAlign = 'left'
    ctx.fillText(DIM_NAME[d][lang], bx, y)
    ctx.textAlign = 'right'
    ctx.font = `400 18px ${MONO}`
    ctx.fillStyle = weak ? C.accent : C.muted
    ctx.fillText(String(score), R, y)
    ctx.textAlign = 'left'
    bar(ctx, bx, y + 14, bw, score, weak ? C.accent : C.ink)
  })

  // Log scale
  const sy = 536
  const sw = R - L
  const sx = (t: number) => L + t * sw
  ctx.strokeStyle = 'rgba(255,255,255,0.3)'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(L, sy + 0.5)
  ctx.lineTo(R, sy + 0.5)
  ctx.stroke()
  ctx.font = `400 15px ${MONO}`
  ctx.fillStyle = C.muted
  ;['100%', '10%', '1%', '0.1%', '0.01%', '0.001%', '0.0001%'].forEach((tick, i) => {
    ctx.fillStyle = 'rgba(255,255,255,0.3)'
    ctx.fillRect(sx(i / 6) - (i === 6 ? 1 : 0), sy - 5, 1, 10)
    ctx.fillStyle = C.muted
    ctx.textAlign = i === 0 ? 'left' : i === 6 ? 'right' : 'center'
    ctx.fillText(tick, sx(i / 6), sy + 30)
  })
  const mx = sx(logPosition(result.topPct))
  ctx.fillStyle = C.bg
  ctx.beginPath()
  ctx.arc(mx, sy, 12, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = C.accent
  ctx.beginPath()
  ctx.arc(mx, sy, 8, 0, Math.PI * 2)
  ctx.fill()

  // Footer
  ctx.textAlign = 'left'
  ctx.font = `400 18px ${SANS}`
  ctx.fillStyle = C.soft
  ctx.fillText(headlineOneLine(lang), L, 604)
  ctx.textAlign = 'right'
  ctx.fillStyle = C.muted
  ctx.font = `400 16px ${MONO}`
  ctx.fillText(host, R, 604)
  ctx.textAlign = 'left'

  return canvas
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
