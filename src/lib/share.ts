import { BENCH } from './bench'
import { TIER, timeLine } from './copy'
import type { Lang } from './questions'
import { displacedQuarter, encodeAnswers, formatPct, type Result } from './scoring'

/** `version` is the edition the answers were given on, which is not always the current one. */
export function shareUrl(levels: readonly (number | null)[], lang: Lang, version: string = BENCH.version): string {
  const url = new URL(window.location.origin + window.location.pathname)
  url.searchParams.set('r', encodeAnswers(levels))
  url.searchParams.set('v', version)
  if (lang === 'en') url.searchParams.set('lang', 'en')
  return url.toString()
}

export function shareText(result: Result, lang: Lang): string {
  const pct = formatPct(result.topPct)
  const time = timeLine(lang, result.months, displacedQuarter(result.months))
  const tier = TIER[result.tier].name[lang]
  return lang === 'zh'
    ? `我在 AI 時代是前 ${pct}%：${tier}。${time}\n你是前百分之幾？`
    : `I rank in the top ${pct}% of the AI era: ${tier}. ${time}\nWhere do you rank?`
}

export async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
