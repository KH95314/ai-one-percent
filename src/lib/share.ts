import { BENCH } from './bench'
import { TIER } from './copy'
import type { Lang } from './questions'
import { encodeAnswers, formatPct, type Result } from './scoring'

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
  const tier = TIER[result.tier].name[lang]
  return lang === 'zh'
    ? `我測出來是 AI 時代的前 ${pct}%（估計），等級是「${tier}」。\n你是前百分之幾？`
    : `I came out in the top ${pct}% of the AI era (an estimate): ${tier}.\nWhere do you rank?`
}

export async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
