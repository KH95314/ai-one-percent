/**
 * Calibrate the percentile on real answers and check whether the questions still discriminate.
 *
 *   npm run calibrate                          # read from Supabase (SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY)
 *   npm run calibrate -- --file answers.json   # or from an export: [{ "version": "2026.12", "answers": "2333…" }]
 *
 * Options
 *   --version 2026.12   edition to calibrate (default: the current one in src/lib/bench.ts)
 *   --sample-share 0.15 the respondents stand for the most AI-engaged 15% of knowledge workers
 *                       (default DEFAULT_SAMPLE_SHARE in src/lib/bench.ts, with its sources).
 *                       1 means the sample is the population.
 *   --min-n 1000        fewer answers than this: the page keeps the model (default MIN_SAMPLE;
 *                       the page itself also refuses anchors below MIN_SAMPLE)
 *   --dry-run           report only, never write src/lib/calibration.json
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { buildAnchors, median as medianOf } from '../src/lib/anchors'
import { BENCH, DEFAULT_SAMPLE_SHARE, MIN_SAMPLE } from '../src/lib/bench'
import { DIMS, ITEMS, KNOWLEDGE, QUESTIONS } from '../src/lib/questions'
import { KNOWLEDGE_POINTS, POINTS, computeResult, markFor, decodeAnswers, formatPct, modelTopPct, type Calibration, type FlagId } from '../src/lib/scoring'

type Row = { version?: unknown; answers?: unknown; lang?: unknown }

const argv = process.argv.slice(2)
const arg = (name: string) => {
  const i = argv.indexOf(`--${name}`)
  return i >= 0 ? argv[i + 1] : undefined
}
const version = arg('version') ?? BENCH.version
const share = Number(arg('sample-share') ?? DEFAULT_SAMPLE_SHARE)
const minN = Math.max(MIN_SAMPLE, Number(arg('min-n') ?? MIN_SAMPLE))
const dryRun = argv.includes('--dry-run')
if (!(share > 0 && share <= 1)) throw new Error('--sample-share must be in (0, 1]')

async function load(): Promise<Row[]> {
  const file = arg('file')
  if (file) return JSON.parse(readFileSync(file, 'utf8'))
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Pass --file, or set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (see .env.example)')
  const rows: Row[] = []
  const page = 1000
  for (let from = 0; ; from += page) {
    const res = await fetch(`${url}/rest/v1/responses?select=version,answers,lang&version=eq.${encodeURIComponent(version)}&order=id`, {
      headers: { apikey: key, Authorization: `Bearer ${key}`, Range: `${from}-${from + page - 1}` },
    })
    if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`)
    const batch = (await res.json()) as Row[]
    rows.push(...batch)
    if (batch.length < page) return rows
  }
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
const variance = (xs: number[]) => {
  const m = mean(xs)
  return xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1)
}
function corr(a: number[], b: number[]) {
  const ma = mean(a)
  const mb = mean(b)
  let num = 0
  let da = 0
  let db = 0
  for (let i = 0; i < a.length; i++) {
    num += (a[i] - ma) * (b[i] - mb)
    da += (a[i] - ma) ** 2
    db += (b[i] - mb) ** 2
  }
  return da && db ? num / Math.sqrt(da * db) : 0
}
const pct = (x: number) => `${(x * 100).toFixed(1)}%`

const all = await load()
if (!Array.isArray(all)) throw new Error('Expected a JSON array of rows: [{ "version": "…", "answers": "…" }]')
const sheets = all.filter((r) => r && typeof r === 'object' && r.version === version).map((r) => decodeAnswers(r.answers)).filter((a): a is number[] => a !== null && a.length === ITEMS.length && a.every((v) => v !== null))
const n = sheets.length
console.log(`\nEdition ${version}: ${n} valid answer sets (${all.length - n} rows skipped: other edition or malformed)\n`)
const path = fileURLToPath(new URL('../src/lib/calibration.json', import.meta.url))
/** Below the threshold only the count is recorded: the page shows it and keeps the hand-set model. */
function writeCount() {
  const out: Calibration = { version, updatedAt: new Date().toISOString().slice(0, 10), n, sampleShare: share, anchors: null }
  writeFileSync(path, JSON.stringify(out, null, 2) + '\n')
  console.log(`\n${n} of ${minN} answers: wrote the count to ${path}; the page keeps the default model.`)
}
if (n < 30) {
  console.log('Too few answers for statistics yet.')
  if (dryRun) console.log('Dry run: src/lib/calibration.json left as it is.')
  else writeCount()
  process.exit(0)
}

const results = sheets.map((s) => computeResult(s))
const composites = results.map((r) => r.composite).sort((a, b) => a - b)
const points = sheets.map((s) => s.map((l, i) => (i < QUESTIONS.length ? POINTS[l] : KNOWLEDGE_POINTS[markFor(i - QUESTIONS.length, l)])))

// ── Distribution ─────────────────────────────────────────────
const median = medianOf(composites)
console.log(`Median composite ${median.toFixed(1)}  →  model says top ${formatPct(modelTopPct(median))}%`)
console.log('  (a well-calibrated model puts the median respondent near top 50% when --sample-share is 1)\n')

// ── Items ────────────────────────────────────────────────────
const warnings: string[] = []
console.log('Question     A-level share 0 / 1 / 2 / 3 / 4              item-rest r')
QUESTIONS.forEach((q, i) => {
  const counts = [0, 0, 0, 0, 0]
  for (const s of sheets) counts[s[i]]++
  const shares = counts.map((c) => c / n)
  const item = points.map((p) => p[i])
  const rest = points.map((p) => p.reduce((a, b) => a + b, 0) - p[i])
  const r = corr(item, rest)
  console.log(`${q.id.padEnd(12)} ${shares.map((x) => pct(x).padStart(6)).join(' ')}    ${r.toFixed(2)}`)
  if (Math.max(...shares) > 0.7) warnings.push(`${q.id}: ${pct(Math.max(...shares))} pick one answer. It barely separates people; move its levels toward today's frontier.`)
  if (shares[4] < 0.01) warnings.push(`${q.id}: the top answer is picked by under 1%. Fine for a frontier marker, but check it is not out of reach for everyone.`)
  if (shares[0] + shares[1] < 0.02) warnings.push(`${q.id}: levels 0–1 are almost never picked. Last year's frontier is this year's floor; rewrite the bottom answers.`)
  if (r < 0.2) warnings.push(`${q.id}: item-rest correlation ${r.toFixed(2)}. It does not move with the rest of the test.`)
})

// ── Knowledge check ──────────────────────────────────────────
console.log('\nKnowledge    right / not sure / wrong                     item-rest r')
KNOWLEDGE.forEach((k, j) => {
  const i = QUESTIONS.length + j
  const marks = sheets.map((s) => markFor(j, s[i]))
  const share = (m: string) => marks.filter((x) => x === m).length / n
  const r = corr(points.map((p) => p[i]), points.map((p) => p.reduce((a, b) => a + b, 0) - p[i]))
  console.log(`${k.id.padEnd(12)} ${['right', 'unsure', 'wrong'].map((m) => pct(share(m)).padStart(6)).join(' ')}                  ${r.toFixed(2)}`)
  if (share('right') > 0.9) warnings.push(`${k.id}: ${pct(share('right'))} answer it correctly. It is common knowledge now; replace it with a harder question.`)
  if (share('right') < 0.25) warnings.push(`${k.id}: fewer answer it correctly than a blind guess would. Check the wording and the answer key.`)
  if (r < 0.2) warnings.push(`${k.id}: item-rest correlation ${r.toFixed(2)}. Knowing it does not go with working this way.`)
})

// ── Dimensions ───────────────────────────────────────────────
console.log('\nDimension    Cronbach α')
for (const d of DIMS) {
  const idx = QUESTIONS.flatMap((q, i) => (q.dim === d ? [i] : []))
  const k = idx.length
  const itemVar = idx.reduce((a, i) => a + variance(points.map((p) => p[i])), 0)
  const totalVar = variance(points.map((p) => idx.reduce((a, i) => a + p[i], 0)))
  const alpha = totalVar ? (k / (k - 1)) * (1 - itemVar / totalVar) : 0
  console.log(`${d.padEnd(12)} ${alpha.toFixed(2)}`)
  if (alpha < 0.5) warnings.push(`${d}: α ${alpha.toFixed(2)}. Its three questions are not measuring the same thing.`)
}

// ── Contradiction flags ──────────────────────────────────────
const flagCount = new Map<FlagId, number>()
for (const r of results) for (const f of r.flags) flagCount.set(f, (flagCount.get(f) ?? 0) + 1)
console.log('\nFlags        ' + ([...flagCount].map(([f, c]) => `${f} ${pct(c / n)}`).join('   ') || 'none raised'))

// ── Repeated answer sets ─────────────────────────────────────
// The insert endpoint is open, so one code sent over and over is the likeliest kind of junk.
const repeats = new Map<string, number>()
for (const s of sheets) repeats.set(s.join(''), (repeats.get(s.join('')) ?? 0) + 1)
const byCount = [...repeats].sort((a, b) => b[1] - a[1])
console.log('\nMost repeated  ' + byCount.slice(0, 3).map(([code, c]) => `${code} ×${c}`).join('   '))
for (const [code, c] of byCount)
  if (c >= 3 && c / n > 0.02) warnings.push(`answer set ${code} appears ${c} times (${pct(c / n)}). Likely junk: remove those rows before writing anchors.`)

console.log(warnings.length ? `\nTo review (${warnings.length}):\n- ${warnings.join('\n- ')}` : '\nNo item warnings.')

// ── Anchors ──────────────────────────────────────────────────
const anchors = buildAnchors(composites, share)
console.log('\nScore   calibrated   model')
for (const [s, y] of anchors) if (s % 10 === 0) console.log(`${String(s).padStart(5)}   ${formatPct(y).padStart(9)}%  ${formatPct(modelTopPct(s)).padStart(7)}%`)

if (dryRun) {
  console.log('\nDry run: src/lib/calibration.json left as it is.')
} else if (n < minN) {
  writeCount()
} else {
  const out: Calibration = { version, updatedAt: new Date().toISOString().slice(0, 10), n, sampleShare: share, anchors }
  writeFileSync(path, JSON.stringify(out, null, 2) + '\n')
  console.log(`\nWrote ${path}. Rebuild and redeploy to use it.`)
}
