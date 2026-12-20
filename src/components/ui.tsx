/* The design system's building blocks. Tokens and class styles live in index.css. */
import type { ReactNode } from 'react'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`card ${className}`}>{children}</div>
}

export function Pill({ children, accent = false }: { children: ReactNode; accent?: boolean }) {
  return (
    <span className="pill" data-tone={accent ? 'accent' : undefined}>
      {children}
    </span>
  )
}

/** A thin bar, 0 to 100. Accent marks the one that needs attention. */
export function Bar({ value, accent = false }: { value: number; accent?: boolean }) {
  return (
    <div className="bar" data-tone={accent ? 'accent' : undefined} role="presentation">
      <span style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  )
}
