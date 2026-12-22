import { BENCH } from './bench'
import { TIER } from './copy'
import type { Lang } from './questions'
import { computeResult, encodeAnswers, formatPct, type Result } from './scoring'

/** `version` is the edition the answers were given on, which is not always the current one. */
export function shareUrl(levels: readonly (number | null)[], lang: Lang, version: string = BENCH.version): string {
  const home = window.location.origin + window.location.pathname.replace(/index\.html$/, '')
  // The published site has one small page per tier and language (scripts/share-pages.ts), so the
  // link previews with that tier's image and then opens the report. The dev server has none.
  const url = new URL(import.meta.env.DEV ? home : `${home}s/${computeResult(levels).tier}-${lang}/`)
  url.searchParams.set('r', encodeAnswers(levels))
  url.searchParams.set('v', version)
  if (import.meta.env.DEV) url.searchParams.set('lang', lang)
  return url.toString()
}

/** The test's own address, with no answers in it: what goes out next to the card image. */
export function homeUrl(lang: Lang): string {
  const home = window.location.origin + window.location.pathname.replace(/index\.html$/, '')
  return import.meta.env.DEV || lang === 'zh' ? home : `${home}en/`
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
