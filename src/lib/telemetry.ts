import { BENCH } from './bench'
import type { Lang } from './questions'
import { encodeAnswers } from './scoring'
import { store } from './storage'

/**
 * Anonymous answer collection for calibration. Sends the edition, one digit per answer
 * and the interface language: nothing that identifies a person. Off unless both env vars are
 * set (see .env.example) and off for anyone who opts out or sends Do Not Track. An opt-out holds
 * for the visit even when the browser refuses to store it. The same edition and answer set is not
 * sent twice in a visit, and, as far as storage allows, not twice from the same browser.
 */
const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const STORE = { optOut: 'aip.optout', sent: 'aip.sent' }

export const collecting = Boolean(URL_ && KEY)

/** The choice made during this visit. It outranks storage, which may be unavailable. */
let chosen: boolean | null = null
const sentThisVisit = new Set<string>()

export const optedOut = () => (chosen ?? store.get(STORE.optOut) === '1') || navigator.doNotTrack === '1'

export function setOptOut(out: boolean) {
  chosen = out
  if (out) store.set(STORE.optOut, '1')
  else store.remove(STORE.optOut)
}

/** Every edition and answer set this browser has already sent, so none is sent twice. */
function sentKeys(): string[] {
  try {
    const raw = JSON.parse(store.get(STORE.sent) ?? '[]')
    return Array.isArray(raw) ? raw.filter((k) => typeof k === 'string') : []
  } catch {
    return []
  }
}

export async function submitAnswers(levels: readonly (number | null)[], lang: Lang): Promise<void> {
  // Calibration takes complete sheets only.
  if (!collecting || optedOut() || levels.some((l) => l === null)) return
  const answers = encodeAnswers(levels)
  const key = `${BENCH.version}:${answers}`
  if (sentThisVisit.has(key) || sentKeys().includes(key)) return
  sentThisVisit.add(key)
  try {
    const res = await fetch(`${URL_}/rest/v1/responses`, {
      method: 'POST',
      headers: { apikey: KEY!, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ version: BENCH.version, answers, lang }),
      keepalive: true,
    })
    if (res.ok) store.set(STORE.sent, JSON.stringify([...sentKeys().filter((k) => k !== key), key].slice(-200)))
    else sentThisVisit.delete(key)
  } catch {
    sentThisVisit.delete(key)
    /* calibration data is best effort: never block or bother the person taking the test */
  }
}
