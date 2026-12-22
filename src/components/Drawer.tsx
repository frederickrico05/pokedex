import { useEffect } from 'react'
import { motion } from 'motion/react'
import { HugeiconsIcon } from '@hugeicons/react'
import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { useT } from '../lib/i18n'

/** A menu that slides in from the left on phones. */
export default function Drawer({ close, brand, children }: { close: () => void; brand: React.ReactNode; children: React.ReactNode }) {
  const t = useT()
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && close()
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', esc)
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', esc) }
  }, [close])

  return (
    <motion.div className="fixed inset-0 z-30 bg-black/50 backdrop-blur-[2px]" onClick={close}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <motion.aside
        role="dialog" aria-modal="true" aria-label={t('nav.menu')} onClick={(e) => e.stopPropagation()}
        className="flex h-full w-72 max-w-[85vw] flex-col overflow-y-auto bg-dex-panel shadow-2xl"
        initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
        transition={{ type: 'spring', stiffness: 380, damping: 36 }}
      >
        <div className="flex h-14 shrink-0 items-center justify-between px-4">
          {brand}
          <button autoFocus onClick={close} aria-label={t('nav.close')}
            className="grid h-10 w-10 place-items-center rounded-xl hover:bg-dex-text/10"><HugeiconsIcon icon={Cancel01Icon} size={20} /></button>
        </div>
        {children}
      </motion.aside>
    </motion.div>
  )
}
