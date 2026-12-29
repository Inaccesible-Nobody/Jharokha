import type { ReactNode } from 'react'
export function Panel({ title, onBack, children }: { title: string; onBack: () => void; children: ReactNode }) {
  return (
    <section className="panel" aria-label={title}>
      <header><button className="back" onClick={onBack} aria-label="Back">
        <svg viewBox="0 0 24 24" aria-hidden><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button><h2>{title}</h2></header>
      {children}
    </section>
  )
}
