import { DIM_SHORT } from '../lib/copy'
import { DIMS, type DimId, type Lang } from '../lib/questions'

const SIZE = 340
const C = SIZE / 2
const R = 112
/** Room either side for the longest label ("Workflow"), and no dead band under the lowest one. */
const PAD = 44
const HEIGHT = 312

function point(i: number, r: number): [number, number] {
  const a = ((-90 + i * 72) * Math.PI) / 180
  return [C + Math.cos(a) * r, C + Math.sin(a) * r]
}

const ring = (r: number) => DIMS.map((_, i) => point(i, r).map((n) => n.toFixed(1)).join(',')).join(' ')

export function Radar({ lang, dims, weakest }: { lang: Lang; dims: Record<DimId, number>; weakest?: DimId }) {
  const reach = (d: DimId) => Math.max(5, (dims[d] / 100) * R)
  const shape = DIMS.map((d, i) => point(i, reach(d)).map((n) => n.toFixed(1)).join(',')).join(' ')
  const summary = DIMS.map((d) => `${DIM_SHORT[d][lang]} ${Math.round(dims[d])}`).join(', ')
  return (
    <svg viewBox={`${-PAD} 0 ${SIZE + 2 * PAD} ${HEIGHT}`} role="img" aria-label={summary} className="mx-auto block w-full max-w-[460px]">
      {[1, 0.75, 0.5, 0.25].map((f) => (
        <polygon key={f} points={ring(R * f)} fill="none" stroke="#fff" strokeOpacity={f === 1 ? 0.3 : 0.12} />
      ))}
      {DIMS.map((d, i) => {
        const [x, y] = point(i, R)
        return <line key={d} x1={C} y1={C} x2={x} y2={y} stroke="#fff" strokeOpacity="0.12" />
      })}
      <polygon points={shape} fill="#fff" fillOpacity="0.1" stroke="var(--color-ink)" strokeWidth="2" strokeLinejoin="round" />
      {DIMS.map((d, i) => {
        const [x, y] = point(i, reach(d))
        return <circle key={d} cx={x} cy={y} r="4.5" fill={d === weakest ? 'var(--color-accent)' : 'var(--color-ink)'} stroke="var(--color-surface)" strokeWidth="2" />
      })}
      {DIMS.map((d, i) => {
        const [x, y] = point(i, R + 20)
        const anchor = Math.abs(x - C) < 6 ? 'middle' : x > C ? 'start' : 'end'
        return (
          <g key={d}>
            <text x={x} y={y} textAnchor={anchor} fontSize="14" fontWeight="500" fill="var(--color-ink)">
              {DIM_SHORT[d][lang]}
            </text>
            <text x={x} y={y + 17} textAnchor={anchor} fontSize="13" fontFamily="var(--font-mono)" fill={d === weakest ? 'var(--color-accent)' : 'var(--color-muted)'}>
              {Math.round(dims[d])}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
