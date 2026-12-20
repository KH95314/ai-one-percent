import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { ITEMS } from './questions'

// No localStorage here (plain Node), which is exactly the case under test: a browser that refuses storage.
const post = vi.fn(async () => ({ ok: true }) as Response)
let t: typeof import('./telemetry')

beforeAll(async () => {
  vi.stubEnv('VITE_SUPABASE_URL', 'http://collector.invalid')
  vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon')
  vi.stubGlobal('fetch', post)
  vi.stubGlobal('navigator', { doNotTrack: '0' })
  t = await import('./telemetry')
})

beforeEach(() => {
  post.mockClear()
  vi.stubGlobal('fetch', post)
})

const sheet = (level: number) => ITEMS.map(() => level)

describe('anonymous collection', () => {
  it('sends a finished sheet once, and never an unfinished one', async () => {
    expect(t.collecting).toBe(true)
    await t.submitAnswers(sheet(1), 'zh')
    await t.submitAnswers(sheet(1), 'zh')
    expect(post).toHaveBeenCalledTimes(1)
    const body = JSON.parse((post.mock.calls[0] as unknown as [string, RequestInit])[1].body as string)
    expect(body).toMatchObject({ lang: 'zh', answers: '1'.repeat(ITEMS.length) })
    expect(Object.keys(body).sort()).toEqual(['answers', 'lang', 'version'])

    await t.submitAnswers([...sheet(2).slice(1), null], 'zh')
    expect(post).toHaveBeenCalledTimes(1)
  })

  it('does not send the same sheet twice when two submissions overlap', async () => {
    await Promise.all([t.submitAnswers(sheet(3), 'en'), t.submitAnswers(sheet(3), 'en')])
    expect(post).toHaveBeenCalledTimes(1)
  })

  it('honours an opt-out even when the browser cannot store it', async () => {
    t.setOptOut(true)
    expect(t.optedOut()).toBe(true)
    await t.submitAnswers(sheet(4), 'en')
    expect(post).not.toHaveBeenCalled()
    t.setOptOut(false)
    await t.submitAnswers(sheet(4), 'en')
    expect(post).toHaveBeenCalledTimes(1)
    expect(t.optedOut()).toBe(false)
  })

  it('honours Do Not Track', async () => {
    vi.stubGlobal('navigator', { doNotTrack: '1' })
    await t.submitAnswers(sheet(0), 'en')
    expect(post).not.toHaveBeenCalled()
  })
})
