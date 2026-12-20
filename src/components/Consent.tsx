import { useState } from 'react'
import { UI } from '../lib/copy'
import type { Lang } from '../lib/questions'
import { collecting, optedOut, setOptOut } from '../lib/telemetry'

/** What is sent on finishing and the switch to stop it. Renders nothing when collection is off. */
export function Consent({ lang, className = '' }: { lang: Lang; className?: string }) {
  const [out, setOut] = useState(optedOut)
  if (!collecting) return null
  return (
    <div className={`flex max-w-[56em] flex-wrap items-center gap-x-4 gap-y-1 leading-[1.7] ${className}`}>
      <p>{out ? UI.optedOut[lang] : UI.dataNotice[lang]}</p>
      <button type="button" className="link min-h-11" onClick={() => (setOptOut(!out), setOut(optedOut()))}>
        {out ? UI.optIn[lang] : UI.optOut[lang]}
      </button>
    </div>
  )
}
