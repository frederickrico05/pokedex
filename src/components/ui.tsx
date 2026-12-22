import { motion } from 'motion/react'
import { useId } from 'react'

export const card = 'rounded-2xl bg-dex-panel p-5'
export const field = 'w-full rounded-xl bg-dex-dark px-3.5 py-2.5 outline-none ring-1 ring-dex-text/10 focus:ring-2 focus:ring-dex-lens'
export const label = 'mb-1.5 block text-sm font-semibold'
export const primaryBtn = 'rounded-xl bg-dex-red px-4 py-2.5 font-bold transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50'
export const quietBtn = 'rounded-xl bg-dex-dark px-4 py-2.5 text-sm font-bold ring-1 ring-dex-text/10 transition hover:ring-dex-text/25 disabled:opacity-50'

/** The title block every page starts with. */
export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <header className="mb-5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {sub && <p className="mt-1 text-sm text-dex-text/60">{sub}</p>}
      </div>
      {action}
    </header>
  )
}

/** A segmented control; the highlight glides between options. */
export function Tabs<T extends string>({ tabs, value, onChange, className = '' }: {
  tabs: readonly (readonly [T, string])[]; value: T; onChange: (v: T) => void; className?: string
}) {
  const group = useId()
  return (
    <div role="tablist" className={`flex w-full max-w-full overflow-x-auto rounded-xl bg-dex-panel p-1 sm:inline-flex sm:w-auto ${className}`}>
      {tabs.map(([id, text]) => (
        <button key={id} role="tab" aria-selected={value === id} onClick={() => onChange(id)}
          className={`relative min-w-0 flex-1 whitespace-nowrap rounded-lg px-1.5 py-2 text-[13px] font-bold sm:flex-none sm:px-4 sm:text-sm transition-colors ${value === id ? 'text-white' : 'text-dex-text/70 hover:text-dex-text'}`}>
          {value === id && <motion.span layoutId={group} className="absolute inset-0 rounded-lg bg-dex-red" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
          <span className="relative">{text}</span>
        </button>
      ))}
    </div>
  )
}

/** A titled settings block. */
export function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className={`${card} mb-4`}>
      <h2 className="text-base font-bold">{title}</h2>
      {hint && <p className="mt-0.5 text-sm text-dex-text/60">{hint}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}
