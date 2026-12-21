import { useEffect, useId, useRef, useState } from 'react'
import { BAND_NAME, UI } from '../lib/copy'
import type { Lang } from '../lib/questions'
import { formatPct, logPosition } from '../lib/scoring'

const TICKS = ['100%', '10%', '1%', '0.1%', '0.01%', '0.001%', '0.0001%']
const EXP_START = logPosition(1)
const FRONTIER_START = logPosition(0.0005)

/** Output per hour as a function of position: flat for most people, then it bends. */
export const curve = (t: number) => (Math.exp(5 * t) - 1) / (Math.exp(5) - 1)

function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, width] as const
}

export function LogChart({ lang, topPct, height, shared = false }: { lang: Lang; topPct?: number; height?: number; shared?: boolean }) {
  const [ref, w] = useWidth()
  const id = useId()
  const small = w < 600
  const h = height ?? (small ? 260 : 380)
  const pad = { l: 1, r: 1, t: 36, b: 52 }
  const plotW = Math.max(0, w - pad.l - pad.r)
  const plotH = h - pad.t - pad.b
  const base = pad.t + plotH
  const x = (t: number) => pad.l + t * plotW
  const y = (t: number) => pad.t + plotH * (1 - (0.05 + 0.88 * curve(t)))
  const line = Array.from({ length: 81 }, (_, i) => i / 80)
    .map((t, i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)},${y(t).toFixed(1)}`)
    .join('')
  const area = `${line}L${x(1)},${base}L${x(0)},${base}Z`
  const pos = topPct === undefined ? null : logPosition(topPct)
  const label = topPct === undefined ? '' : `${(shared ? UI.them : UI.you)[lang]}${lang === 'zh' ? '：' : ': '}${UI.top[lang]} ${formatPct(topPct)}%`
  // Estimated at 14px: a CJK character is about a full em, Latin text about 0.6 of one.
  const labelW = [...label].reduce((s, c) => s + (/[\u3000-\u9fff\uff00-\uffef]/.test(c) ? 14 : 8.5), 0) + 24
  const flip = pos !== null && x(pos) + labelW + 12 > w
  // Flipped or not, the label stays inside the chart on a narrow phone.
  const labelX = pos === null ? 0 : Math.max(0, Math.min(w - labelW, flip ? x(pos) - labelW - 10 : x(pos) + 10))

  return (
    <div ref={ref} className="w-full">
      {w > 0 && (
        <svg width={w} height={h} role="img" aria-label={topPct === undefined ? UI.scaleCaption[lang] : `${(shared ? UI.curveTitleShared : UI.curveTitle)[lang]}${lang === 'zh' ? '：' : ': '}${label}`} className="block">
          <defs>
            <linearGradient id={`${id}a`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor="#fff" stopOpacity="0.14" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
          </defs>

          <rect x={x(EXP_START)} y={pad.t} width={x(FRONTIER_START) - x(EXP_START)} height={plotH} fill="#fff" opacity="0.035" />
          <rect x={x(FRONTIER_START)} y={pad.t} width={x(1) - x(FRONTIER_START)} height={plotH} fill="#fff" opacity="0.09" />

          {TICKS.map((tick, i) => {
            const show = !small || i % 2 === 0
            return (
              <g key={tick}>
                <line x1={x(i / 6)} x2={x(i / 6)} y1={pad.t} y2={base + (show ? 6 : 0)} stroke="var(--color-line)" />
                {show && (
                  <text
                    x={x(i / 6) + (i === 0 ? 1 : i === 6 ? -1 : 0)}
                    y={base + 24}
                    fontSize="13"
                    fontFamily="var(--font-mono)"
                    fill="var(--color-muted)"
                    textAnchor={i === 0 ? 'start' : i === 6 ? 'end' : 'middle'}
                  >
                    {tick}
                  </text>
                )}
              </g>
            )
          })}
          <line x1={x(0)} x2={x(1)} y1={base} y2={base} stroke="rgb(255 255 255 / 0.3)" />

          <g fontSize="13" fontWeight="500">
            <text x={x(0) + 1} y={pad.t - 14} fill="var(--color-muted)">{BAND_NAME.linear[lang]}</text>
            <text x={x(EXP_START) + 1} y={pad.t - 14} fill="var(--color-ink)">{BAND_NAME.exponential[lang]}</text>
            <text x={x(1) - 1} y={pad.t - 14} fill="var(--color-ink)" textAnchor="end">{BAND_NAME.frontier[lang]}</text>
          </g>
          <text x={x(0.5)} y={h - 4} fontSize="13" fill="var(--color-muted)" textAnchor="middle">
            {UI.curveX[lang]}
          </text>

          <path d={area} fill={`url(#${id}a)`} />
          <path d={line} fill="none" stroke="var(--color-ink)" strokeWidth="2" strokeLinejoin="round" />
          <text x={x(0.66)} y={y(0.66) - 16} fontSize="13" fill="var(--color-soft)" textAnchor="end">
            {UI.curveY[lang]}
          </text>

          {pos !== null && (
            <g>
              <line x1={x(pos)} x2={x(pos)} y1={pad.t} y2={base} stroke="var(--color-accent)" strokeWidth="1.5" />
              <circle cx={x(pos)} cy={y(pos)} r="6.5" fill="var(--color-accent)" stroke="var(--color-surface)" strokeWidth="3" />
              <g transform={`translate(${labelX}, ${pad.t + 12})`}>
                <rect width={labelW} height="30" rx="8" fill="var(--color-accent)" />
                <text x={labelW / 2} y="20" fontSize="14" fontWeight="500" fill="var(--color-accent-ink)" textAnchor="middle">
                  {label}
                </text>
              </g>
            </g>
          )}
        </svg>
      )}
    </div>
  )
}
