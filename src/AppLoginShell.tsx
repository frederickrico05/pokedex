import { motion, useReducedMotion } from 'motion/react'
import LanguageMenu from './components/LanguageMenu'
import ThemeToggle from './components/ThemeToggle'

/** The Android app's login screen: the whole phone is a Poké Ball, with the form on the lower half. */
export default function AppLoginShell({ title, busy, back, children }: {
  title: string; busy: boolean; back?: () => void; children: React.ReactNode
}) {
  const still = useReducedMotion()
  return (
    <main className="flex min-h-dvh flex-col bg-dex-panel">
      {/* Height follows the screen, so the header shrinks when the keyboard opens. */}
      <header className="bg-dex-red relative flex h-[32dvh] min-h-44 shrink-0 flex-col px-4 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between">
          {back ? (
            <button type="button" onClick={back} aria-label="Back" className="grid h-11 w-11 place-items-center rounded-full text-2xl active:bg-white/20">←</button>
          ) : <span />}
          <div className="flex items-center rounded-full bg-dex-panel text-dex-text"><LanguageMenu /><ThemeToggle /></div>
        </div>
        <h1 className="grid flex-1 place-items-center pb-8 text-center font-display text-2xl leading-relaxed">POKÉDEX GO</h1>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-3 translate-y-1/2 bg-[#111]" />
        <motion.div aria-hidden
          animate={busy && !still ? { rotate: [-18, 18, -18] } : { rotate: 0 }}
          transition={busy && !still ? { duration: 0.6, repeat: Infinity } : undefined}
          className="absolute bottom-0 left-1/2 z-10 -ml-10 grid h-20 w-20 translate-y-1/2 place-items-center rounded-full border-[7px] border-[#111] bg-white">
          <span className={`h-10 w-10 rounded-full border-[3px] border-[#111] transition-colors ${busy ? 'bg-dex-lens' : 'bg-white'}`} />
        </motion.div>
      </header>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col px-6 pt-16 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <h2 className="mb-6 text-2xl font-extrabold tracking-tight">{title}</h2>
        {children}
      </div>
    </main>
  )
}
