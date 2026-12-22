import { useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'

// Modeled on React Bits "Glide Select", plus a scrolling menu so long lists fit on phones.
export type Option = { value: string; label: string }

export function GlideSelect({
  options, value, onChange, label, className = '', menuClassName = '', icon,
}: {
  options: Option[]; value: string; onChange: (v: string) => void; label: string; className?: string
  /** Extra classes for the open list, e.g. to make it wider than the button. */
  menuClassName?: string; icon?: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [up, setUp] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const id = useId()
  const selected = Math.max(0, options.findIndex((o) => o.value === value))

  const show = () => {
    const r = root.current!.getBoundingClientRect()
    const below = window.innerHeight - r.bottom
    setUp(below < 260 && r.top > below)
    setActive(selected)
    setOpen(true)
  }
  const pick = (i: number) => { onChange(options[i].value); setOpen(false) }

  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  // Scroll only the menu (never the page) to keep the keyboard highlight visible.
  const reveal = (i: number) => {
    const li = document.getElementById(`${id}-${i}`)
    const ul = li?.parentElement
    if (!li || !ul) return
    if (li.offsetTop < ul.scrollTop) ul.scrollTop = li.offsetTop
    else if (li.offsetTop + li.offsetHeight > ul.scrollTop + ul.clientHeight)
      ul.scrollTop = li.offsetTop + li.offsetHeight - ul.clientHeight
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (!open) {
      if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(e.key)) { e.preventDefault(); show() }
      return
    }
    const move = (i: number) => {
      e.preventDefault()
      const next = Math.min(options.length - 1, Math.max(0, i))
      setActive(next)
      reveal(next)
    }
    if (e.key === 'ArrowDown') move(active + 1)
    else if (e.key === 'ArrowUp') move(active - 1)
    else if (e.key === 'Home') move(0)
    else if (e.key === 'End') move(options.length - 1)
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(active) }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false) }
    else if (e.key === 'Tab') setOpen(false)
    else if (e.key.length === 1) {
      const n = options.length
      const hit = Array.from({ length: n }, (_, k) => (active + k + 1) % n)
        .find((i) => options[i].label.toLowerCase().startsWith(e.key.toLowerCase()))
      if (hit !== undefined) move(hit)
    }
  }

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        type="button" role="combobox" aria-label={label} aria-expanded={open} aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => (open ? setOpen(false) : show())} onKeyDown={onKey}
        className="flex h-full w-full items-center justify-between gap-2 rounded-[inherit] bg-inherit px-3 py-2.5 text-left capitalize outline-none focus-visible:ring-2 focus-visible:ring-dex-lens"
      >
        <span className="flex min-w-0 items-center gap-2">{icon}<span className="truncate">{options[selected]?.label}</span></span>
        <motion.span aria-hidden animate={{ rotate: open ? 180 : 0 }} className="text-xs text-dex-text/60">▼</motion.span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            id={`${id}-list`} role="listbox" aria-label={label} layoutScroll
            ref={(ul) => { if (ul && !ul.dataset.ready) { ul.dataset.ready = '1'; reveal(selected) } }}
            initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.14 }}
            style={{ transformOrigin: up ? 'bottom' : 'top' }}
            className={`absolute left-0 right-0 z-20 max-h-[min(18rem,45vh)] overflow-y-auto overscroll-contain [scrollbar-width:thin] rounded-xl border border-dex-text/10 bg-dex-panel p-1 shadow-2xl ${up ? 'bottom-full mb-1.5' : 'top-full mt-1.5'} ${menuClassName}`}
          >
            {options.map((o, i) => (
              <li
                key={o.value} id={`${id}-${i}`} role="option" aria-selected={i === selected}
                onPointerMove={() => i !== active && setActive(i)} onClick={() => pick(i)}
                className="relative cursor-pointer select-none rounded-lg px-3 py-2 capitalize"
              >
                {i === active && (
                  <motion.span layoutId={`${id}-glide`} className="absolute inset-0 rounded-lg bg-dex-red"
                    transition={{ type: 'spring', stiffness: 600, damping: 45 }} />
                )}
                <span className="relative flex justify-between gap-2">
                  {o.label}
                  {i === selected && <span aria-hidden>✓</span>}
                </span>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
