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
 *   tsx scripts/share-pages.ts --images   print the image URL for each tier, to screenshot
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { SITE_URL } from '../src/lib/bench'
import { TIER, UI } from '../src/lib/copy'
import type { Lang } from '../src/lib/questions'
import { RANK, TIER_LADDER, formatPct, logPosition } from '../src/lib/scoring'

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
  for (const { tier, within } of TIER_LADDER)
    for (const lang of LANGS) {
      const q = new URLSearchParams({
        lang,
        brand: UI.title[lang],
        rank: `${UI.rank[lang]} ${RANK[tier]}`,
        range: range(within, lang),
        name: TIER[tier].name[lang],
        ask: UI.tagline[lang],
        t: String(0.08 + 0.84 * logPosition(Math.min(within, 60))),
      })
      console.log(`${tier}-${lang}\t?${q}`)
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
      image: `${SITE_URL}og.png`,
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
