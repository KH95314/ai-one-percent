/**
 * Link previews for a static site. A crawler does not run the app, so every link would preview
 * the same. This writes one small page per tier and language into the build:
 *
 *   dist/s/<tier>-<lang>/index.html   meta tags and image for that tier, then on to the app
 *   dist/en/index.html                the English entry page, with English meta tags
 *
 * A shared result links to its tier's page (see shareUrl); the page hands the query string on.
 *
 *   tsx scripts/share-pages.ts            write the pages (part of npm run build)
 *   tsx scripts/share-pages.ts --images   render every preview PNG with headless Chrome
 */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'
import { join } from 'node:path'
import { SITE_URL } from '../src/lib/bench'
import { TIER, UI } from '../src/lib/copy'
import type { Lang } from '../src/lib/questions'
import { TIER_LADDER, formatPct } from '../src/lib/scoring'

const LANGS: Lang[] = ['zh', 'en']
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

const range = (within: number, lang: Lang) =>
  within === 100 ? (lang === 'zh' ? '前 50% 之外' : 'Outside the top 50%') : lang === 'zh' ? `前 ${formatPct(within)}% 以內` : `Top ${formatPct(within)}%`

function page(o: { lang: Lang; title: string; description: string; image: string; url: string; to: string }): string {
  return `<!doctype html>
<html lang="${o.lang === 'zh' ? 'zh-Hant' : 'en'}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${esc(o.title)}</title>
    <meta name="description" content="${esc(o.description)}" />
    <meta name="robots" content="noindex" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${esc(o.title)}" />
    <meta property="og:description" content="${esc(o.description)}" />
    <meta property="og:url" content="${o.url}" />
    <meta property="og:image" content="${o.image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <script>location.replace(${JSON.stringify(o.to)} + location.search.replace(/^\\?/, ${JSON.stringify(o.to.includes('?') ? '&' : '?')}).replace(/[?&]$/, ''))</script>
  </head>
  <body>
    <noscript><a href="${o.to}">${esc(o.title)}</a></noscript>
  </body>
</html>
`
}

if (process.argv.includes('--images')) {
  // [tier, language, file]; a null tier is the home page's own preview.
  const jobs = [
    ...TIER_LADDER.flatMap(({ tier }) => LANGS.map((lang) => [tier, lang, `s/${tier}-${lang}.png`])),
    [null, 'zh', 'og.png'],
    [null, 'en', 'og-en.png'],
  ]
  const [bundle] = await build({
    configFile: false,
    build: { write: false, lib: { entry: 'src/lib/card.ts', name: 'Card', formats: ['iife'] } },
  })
  const html = readFileSync(join(import.meta.dirname, 'share-image.html'), 'utf8')
    .replace('/* jobs */', JSON.stringify(jobs))
    .replace('/* host */', SITE_URL.replace(/^https?:\/\//, '').replace(/\/$/, ''))
    .replace('/* bundle */', () => bundle.output[0].code)
  const dir = mkdtempSync(join(tmpdir(), 'tier-images-'))
  try {
    const file = join(dir, 'index.html')
    writeFileSync(file, html)
    const chrome = process.env.CHROME_BIN || (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'google-chrome')
    // Chrome can stay open after printing the page, so stop it at the closing tag.
    const dom = await new Promise<string>((resolve, reject) => {
      const child = spawn(chrome, [
        '--headless', '--disable-gpu', '--dump-dom', '--virtual-time-budget=60000', `--user-data-dir=${dir}/profile`,
        ...(process.env.CHROME_SINGLE_PROCESS ? ['--single-process', '--no-zygote'] : []),
        pathToFileURL(file).href,
      ], { stdio: ['ignore', 'pipe', 'ignore'] })
      let out = ''
      const timer = setTimeout(() => child.kill(), 90000)
      child.stdout.setEncoding('utf8').on('data', (chunk: string) => {
        out += chunk
        if (out.trimEnd().endsWith('</html>')) child.kill()
      })
      child.on('error', reject)
      child.on('close', () => {
        clearTimeout(timer)
        resolve(out)
      })
    })
    if (dom.includes('<pre id="failure">')) throw new Error('Preview rendering failed. Check Google Fonts access and Chrome logs.')
    const images = Array.from(dom.matchAll(/<img hidden="" src="data:image\/png;base64,([^"]+)"/g), ([, data]) => Buffer.from(data, 'base64'))
    if (images.length !== jobs.length || images.some((img) => img.readUInt32BE(16) !== 1200 || img.readUInt32BE(20) !== 630))
      throw new Error(`Expected ${jobs.length} 1200×630 previews, received ${images.length}`)
    mkdirSync('public/s', { recursive: true })
    images.forEach((img, i) => writeFileSync(`public/${jobs[i][2]}`, img))
  } finally {
    rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
  }
} else {
  const dist = join(import.meta.dirname, '..', 'dist')
  const write = (dir: string, html: string) => {
    mkdirSync(join(dist, dir), { recursive: true })
    writeFileSync(join(dist, dir, 'index.html'), html)
  }
  for (const { tier, within } of TIER_LADDER)
    for (const lang of LANGS) {
      const name = TIER[tier].name[lang]
      write(
        `s/${tier}-${lang}`,
        page({
          lang,
          title: lang === 'zh' ? `${UI.title.zh}：${name}（${range(within, lang)}）` : `${UI.title.en}: ${name} (${range(within, lang)})`,
          description: UI.tagline[lang] + (lang === 'zh' ? ' 22 題，約 6 分鐘。' : ' 22 questions, about 6 minutes.'),
          image: `${SITE_URL}s/${tier}-${lang}.png`,
          url: `${SITE_URL}s/${tier}-${lang}/`,
          // The language is always named: a Chinese report opens in Chinese even in an English browser.
          to: `../../?lang=${lang}`,
        }),
      )
    }
  write(
    'en',
    page({
      lang: 'en',
      title: `${UI.title.en} | ${UI.tagline.en}`,
      description: '22 questions that estimate where you rank in the AI era: the 99%, the 1% or the 0.0001%. About 6 minutes, no sign-up.',
      image: `${SITE_URL}og-en.png`,
      url: `${SITE_URL}en/`,
      to: '../?lang=en',
    }).replace(
      '    <meta name="robots" content="noindex" />\n',
      `    <link rel="canonical" href="${SITE_URL}en/" />
    <link rel="alternate" hreflang="zh-Hant" href="${SITE_URL}" />
    <link rel="alternate" hreflang="en" href="${SITE_URL}en/" />
    <link rel="alternate" hreflang="x-default" href="${SITE_URL}" />\n`,
    ),
  )
  console.log(`share pages: ${TIER_LADDER.length * LANGS.length} tier pages and /en/ written to dist`)
}
