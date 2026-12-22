import { useEffect, useRef } from 'react'
import { TIER, UI, comparisonLine } from '../lib/copy'
import { paintPyramid, pyramidLayout, tierRange } from '../lib/pyramid'
import type { Lang } from '../lib/questions'
import { RANK, type TierId } from '../lib/scoring'

type Props = { topPct: number; tier: TierId; lang: Lang; shared: boolean }

export function Pyramid({ topPct, tier, lang, shared }: Props) {
  const comparison = comparisonLine(topPct, lang)
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    let elapsed = motion.matches || !window.IntersectionObserver ? Infinity : 0
    let frame = 0
    let live = true
    let rows: ReturnType<typeof pyramidLayout>
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      paintPyramid(ctx, rows, lang, shared, elapsed)
    }
    function resize() {
      const { width, height } = canvas.getBoundingClientRect()
      canvas.width = Math.round(width * devicePixelRatio)
      canvas.height = Math.round(height * devicePixelRatio)
      ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0)
      rows = pyramidLayout(width, height, tier)
      draw()
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(canvas)
    document.fonts?.ready.then(() => live && draw())
    const enter = elapsed === 0 ? new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio < 0.35) return
      enter?.disconnect()
      const start = performance.now()
      function tick(now: number) {
        elapsed = motion.matches ? Infinity : now - start
        draw()
        if (elapsed < 960) frame = requestAnimationFrame(tick)
      }
      frame = requestAnimationFrame(tick)
    }, { threshold: 0.35 }) : null
    enter?.observe(canvas)
    return () => {
      live = false
      cancelAnimationFrame(frame)
      enter?.disconnect()
      observer.disconnect()
    }
  }, [tier, lang, shared])

  return (
    <figure className="mx-auto my-10 max-w-[800px]">
      <canvas ref={ref} className="h-[490px] w-full sm:h-[546px]" role="img"
        aria-label={`${(shared ? UI.them : UI.you)[lang]} · ${RANK[tier]} · ${TIER[tier].name[lang]} · ${tierRange(tier)}`} />
      <figcaption className="mt-5 text-center">
        {comparison && <p className="mb-2 text-lg font-medium">{comparison}</p>}
        <p className="text-muted text-sm">{UI.pyramidNote[lang]}</p>
      </figcaption>
    </figure>
  )
}
