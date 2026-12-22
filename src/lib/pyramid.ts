import { TIER, UI } from './copy'
import type { Lang } from './questions'
import { RANK, TIER_LADDER, formatPct, type TierId } from './scoring'

export const SANS = '"Instrument Sans", "Noto Sans TC", "PingFang TC", sans-serif'
export const MONO = '"DM Mono", "Noto Sans TC", monospace'
const pink = '#ff488b'
const gold = ['#fff1af', '#f4c55d', '#be812e']
const tones = [gold[1], '#e3dfe8', '#cbbecb', '#b39faf', '#997f93', '#846a7f', '#72566d']

const shades = tones.map((tone) => {
  const channels = tone.slice(1).match(/../g)!.map((hex) => parseInt(hex, 16))
  return Array.from({ length: 5 }, (_, depth) => [0, 1, 2].map((variation) => {
    const light = 1 - depth * 0.115 - variation * 0.035
    return `rgb(${channels.map((value) => Math.round(value * light)).join(',')})`
  }))
})

export function tierRange(tier: TierId) {
  const i = TIER_LADDER.findIndex((row) => row.tier === tier)
  const { within } = TIER_LADDER[i]
  return within === 100 ? `> ${formatPct(TIER_LADDER[i - 1].within)}%` : `≤ ${formatPct(within)}%`
}

/** `current` is null on the home page's preview, where nobody has a place yet. */
export function pyramidLayout(width: number, height: number, current: TierId | null) {
  const compact = width < 560
  const summitHeight = 116
  const step = (height - summitHeight) / (TIER_LADDER.length - 1)
  const crowd = width - (compact ? Math.min(154, width * 0.49) : 245)
  return TIER_LADDER.map(({ tier }, i) => {
    const active = tier === current
    const y = i ? summitHeight + (i - 1) * step : 0
    const rowHeight = i ? step : summitHeight
    const label = { x: crowd + 6, y, width: width - crowd - 10, height: rowHeight }
    // Stagger the back lines so heads stay visible through the crowd.
    const layers = compact
      ? [[1], [2, 3], [3, 4, 5], [5, 6, 7], [7, 8, 9], [8, 9, 10, 11], [9, 10, 11, 12, 13]][i]
      : [[1], [4, 5], [8, 9], [11, 12, 13], [15, 16, 17], [18, 19, 20, 21], [23, 24, 25, 26, 27]][i]
    const span = crowd * (compact ? 0.24 + i * 0.123 : 0.12 + i * 0.144)
    const pitch = span / layers.at(-1)!
    const base = Math.min(33, pitch * 1.87, (step - 6) / (1 + (layers.length - 1) * 0.36))
    const spacing = Math.min(base * 0.55, (step - 5 - base) / Math.max(1, layers.length - 1))
    const figures = layers.flatMap((count, line) => {
      const depth = layers.length - line - 1
      return Array.from({ length: count }, (_, j) => {
        const hero = active && !depth && j === (count - 1) / 2
        const seed = (j * 31 + i * 17 + line * 7) % 13
        const h = !i ? 64 : hero ? Math.min(step - 26, Math.max(30, base * 1.2)) : base * (0.88 + seed / 100)
        const w = h * 0.6
        const center = crowd / 2 + (j - (count - 1) / 2) * pitch
        return { x: center - w / 2, y: y + rowHeight - (i ? 3 : 13) - depth * spacing - h, width: w, height: h, hero, seed, depth }
      })
    })
    return { tier, active, span, label, figures, range: tierRange(tier) }
  })
}

type Rows = ReturnType<typeof pyramidLayout>
type Context = CanvasRenderingContext2D

function summit(ctx: Context) {
  const halo = ctx.createRadialGradient(12, 15, 0, 12, 15, 35)
  halo.addColorStop(0, '#f4c55d54')
  halo.addColorStop(0.55, '#ec9b3621')
  halo.addColorStop(1, '#ec9b3600')
  ctx.fillStyle = halo
  ctx.fillRect(-23, -20, 70, 70)
  ctx.fillStyle = gold[0]
  for (const [x, y, r] of [[-6, 6, 3], [33, 16, 2.5], [26, -3, 1.6], [-11, 23, 1.5]]) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(r * 0.8, r)
    ctx.fill(new Path2D('M0 -1 Q0 0 1 0 Q0 0 0 1 Q0 0 -1 0 Q0 0 0 -1'))
    ctx.restore()
  }
  const metal = ctx.createLinearGradient(-9, 0, 32, 0)
  gold.forEach((tone, j) => metal.addColorStop(j / 2, tone))
  ctx.fillStyle = metal
  ctx.fill(new Path2D('M5 -1 L3 -8 L8 -5 L12 -10 L16 -5 L21 -8 L19 -1 Z'))
  for (let j = 0; j < 3; j++) {
    ctx.beginPath()
    ctx.roundRect(-1 - j * 6, 40 + j * 2.5, 26 + j * 12, 2, 0.7)
    ctx.fill()
  }
}

function person(ctx: Context, figure: Rows[number]['figures'][number], i: number) {
  const { x, y, width, height, hero, seed, depth } = figure
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(width / 24, height / 40)
  if (!i) {
    summit(ctx)
    const ramp = ctx.createLinearGradient(0, 0, 0, 40)
    gold.forEach((color, index) => ramp.addColorStop(index / 2, color))
    ctx.fillStyle = ramp
  } else {
    // Mix solid tones so the back lines never show through a nearer figure.
    ctx.fillStyle = hero ? pink : shades[i][depth][seed % 3]
  }
  ctx.strokeStyle = '#0d060b'
  ctx.lineWidth = 44 / height
  ctx.lineJoin = 'round'
  const pose = i && !hero ? seed % 4 : 0
  const body = (silhouettes[pose] ??= silhouette(pose))
  ctx.stroke(body)
  ctx.fill(body)
  ctx.restore()
}

export function paintPyramid(ctx: Context, rows: Rows, lang: Lang, shared: boolean, ms = Infinity) {
  const crowd = rows[0].label.x - 6
  const compact = rows[0].label.width < 200
  const size = compact ? 13 : 20
  const clamp = (v: number) => Math.max(0, Math.min(1, v))
  rows.forEach(({ label, tier, active, span, figures, range }, i) => {
    const { x, y, width, height } = label
    // The two label lines keep the same spacing in the taller top row.
    const middle = y + height / 2
    const gap = rows[1].label.height
    const reveal = clamp((ms - (rows.length - i - 1) * 90) / 180)
    const land = clamp((ms - 720) / 240)
    ctx.save()
    ctx.translate(0, (1 - reveal) * 6)
    ctx.globalAlpha = reveal
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'left'
    ctx.fillStyle = active ? pink : i ? '#d6ced3' : gold[1]
    ctx.font = `500 ${size}px ${MONO}`
    ctx.fillText(RANK[tier], x, middle - gap * 0.17)
    ctx.font = `400 ${size - (compact ? 1 : 2)}px ${MONO}`
    ctx.fillText(range, x + size * 2.3, middle - gap * 0.17, width - size * 2.3)
    ctx.font = `500 ${size}px ${SANS}`
    ctx.fillText(TIER[tier].name[lang], x, middle + gap * 0.19, width)
    ctx.fillStyle = active ? pink : '#ffffff20'
    ctx.fillRect(x, y + height - 1, width, 1)

    if (i) {
      ctx.fillStyle = '#ffffff24'
      ctx.fillRect((crowd - span) / 2, y + height - 2, span, 1)
    }
    for (const figure of figures) {
      if (!figure.hero) person(ctx, figure, i)
    }
    const hero = figures.find((f) => f.hero)
    if (hero) {
      ctx.globalAlpha *= land
      ctx.translate(0, -12 * (1 - land) ** 2)
      person(ctx, hero, i)
      ctx.font = `500 ${compact ? 12 : 18}px ${SANS}`
      ctx.textAlign = 'center'
      const marker = (shared ? UI.them : UI.you)[lang]
      const w = ctx.measureText(marker).width + 14
      const h = compact ? 16 : 22
      const above = hero.y - (i ? h / 2 + 1 : 29)
      ctx.fillStyle = '#0d060b'
      ctx.beginPath()
      ctx.roundRect((crowd - w) / 2, above - h / 2, w, h, h / 2)
      ctx.fill()
      ctx.fillStyle = pink
      ctx.fillText(marker, crowd / 2, above)
    }
    ctx.restore()
  })
}

// Construct paths only in a canvas environment and reuse them across reveal frames.
const silhouettes: Path2D[] = []

function silhouette(pose: number) {
  const body = new Path2D('M2 23 Q2 13 12 13 Q22 13 22 23 L22 26 Q22 29 18 28 L18 37 Q18 40 15 40 Q13 40 13 37 L13 28 H11 V37 Q11 40 8 40 Q6 40 6 37 L6 28 Q2 29 2 26 Z')
  body.moveTo(18, 6)
  body.arc(12, 6, 6, 0, Math.PI * 2)
  if (pose === 1) {
    body.moveTo(10, 3)
    body.arc(7, 3, 3, 0, Math.PI * 2)
  } else if (pose === 2) {
    body.roundRect(11, 4, 11, 2.5, 1)
  } else if (pose === 3) {
    body.roundRect(1, 8, 4.5, 16, 2)
  }
  return body
}
