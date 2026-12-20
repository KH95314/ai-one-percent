import type { Lang } from '../lib/questions'
import { UI } from '../lib/copy'
import { Bar, Card, Pill } from './ui'

const COLORS: [string, string, string][] = [
  ['bg', '#0D060B', 'Page ground'],
  ['surface', '#1B0E17', 'Cards'],
  ['raise', '#26151F', 'Selected answer'],
  ['ink', '#FFFFFF', 'Text, data, bars'],
  ['soft', '#D6CED3', 'Secondary reading text'],
  ['muted', '#9A8F97', 'Labels and figures only'],
  ['line', 'rgba(255,255,255,.13)', 'Hairlines, empty bars'],
  ['accent', '#FF488B', 'Main action, focus, you'],
]

/** Living reference for the tokens and components. Open with ?ds=1. */
export function DesignSystem({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  return (
    <main className="flow wrap space-y-24 !pt-32 pb-32">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="display text-5xl sm:text-6xl">{UI.designSystem[lang]}</h1>
        <button type="button" className="btn btn-secondary" onClick={onBack}>
          {UI.backHome[lang]}
        </button>
      </div>

      <section>
        <h2 className="h2">
          Color <span className="text-muted">Neutral first. One accent.</span>
        </h2>
        <ul className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-8">
          {COLORS.map(([name, value, use]) => (
            <li key={name}>
              <div className="border-line h-24 rounded-xl border" style={{ background: value }} />
              <p className="mt-3 font-medium">{name}</p>
              <p className="figure">{value}</p>
              <p className="text-soft mt-1 text-sm leading-snug">{use}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2 className="h2">
          Type <span className="text-muted">Instrument Sans, Noto Sans TC, DM Mono.</span>
        </h2>
        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          <Card className="space-y-5 p-8">
            <p className="display text-7xl">前 1.4%</p>
            <p className="display text-5xl">指數操作者 Operator</p>
            <p className="h2">Section heading, 500</p>
            <p className="text-lg leading-[1.7]">內文 Body, 400, 18 / 1.7。每天用 AI 聊天的人很多。</p>
            <p className="text-soft">Secondary reading text, soft</p>
          </Card>
          <Card className="space-y-5 p-8">
            <p className="label">Label, 13px, 500, sentence case</p>
            <p className="figure">100%   10%   1%   0.1%   0.01%</p>
            <p className="text-soft leading-[1.7]">
              Display 500 with tight tracking. Weight never goes above 500 in headings. Muted is for labels and figures; anything people read is ink or soft.
            </p>
          </Card>
        </div>
      </section>

      <section>
        <h2 className="h2">
          Components <span className="text-muted">One primary, one secondary.</span>
        </h2>
        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          <Card className="space-y-5 p-7">
            <span className="label">Buttons</span>
            <div className="flex flex-wrap gap-3">
              <button type="button" className="btn btn-primary">Primary</button>
              <button type="button" className="btn btn-secondary">Secondary</button>
              <button type="button" className="btn btn-primary" disabled>Disabled</button>
            </div>
            <span className="label">Pills</span>
            <div className="flex flex-wrap gap-2">
              <Pill>Neutral</Pill>
              <Pill accent>Accent</Pill>
            </div>
            <span className="label">Keycaps</span>
            <div className="flex gap-1.5">
              <kbd className="keycap">1</kbd>
              <kbd className="keycap">A</kbd>
              <kbd className="keycap">Enter</kbd>
            </div>
          </Card>
          <Card className="space-y-5 p-7">
            <span className="label">Bars</span>
            <Bar value={82} />
            <Bar value={55} />
            <Bar value={24} accent />
            <p className="text-soft leading-[1.7]">Ink for a score. Accent only for the one that needs attention.</p>
          </Card>
          <Card className="space-y-2.5 p-7">
            <span className="label">Answer option</span>
            <button type="button" role="radio" aria-checked="false" className="option">
              <span className="key">A</span>
              <span>Resting</span>
            </button>
            <button type="button" role="radio" aria-checked="true" className="option">
              <span className="key">B</span>
              <span>Selected</span>
            </button>
          </Card>
        </div>
      </section>

      <section>
        <h2 className="h2">
          Motion <span className="text-muted">Fast, and only where it answers you.</span>
        </h2>
        <ul className="border-line mt-10 border-t">
          {[
            ['Button hover', 'Steps up 1px, fill lightens', '150ms'],
            ['Button press', 'Sinks 1px, scale 0.985', '90ms'],
            ['Answer option', 'Border and fill change; no movement', '150ms'],
            ['Screen entrance', 'Opening block settles once on load', '600ms'],
            ['Next question', 'No animation: it is driven by the keyboard', '0ms'],
          ].map(([what, how, time]) => (
            <li key={what} className="border-line grid gap-x-6 gap-y-1 border-b py-4 sm:grid-cols-[14rem_1fr_5rem]">
              <span className="font-medium">{what}</span>
              <span className="text-soft">{how}</span>
              <span className="figure sm:text-right">{time}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
