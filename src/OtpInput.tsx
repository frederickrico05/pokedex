import { motion } from 'motion/react'
import { useState } from 'react'

// One real <input> (paste, SMS/email autofill and screen readers work) drawn as separate boxes.
export function OtpInput({
  value, onChange, length = 6, disabled,
}: { value: string; onChange: (v: string) => void; length?: number; disabled?: boolean }) {
  const [focused, setFocused] = useState(false)
  const cursor = Math.min(value.length, length - 1)
  return (
    <div className="relative">
      <div className="flex gap-2" aria-hidden>
        {Array.from({ length }, (_, i) => {
          const active = focused && i === cursor
          return (
            <div
              key={i}
              className={`grid h-14 flex-1 place-items-center rounded-xl border-2 bg-dex-dark font-display text-lg transition ${
                active ? 'border-dex-lens shadow-[0_0_14px_var(--color-dex-lens)]' : value[i] ? 'border-dex-text/30' : 'border-dex-text/10'
              }`}
            >
              {value[i] ? (
                <motion.span key={value[i]} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 500, damping: 25 }}>
                  {value[i]}
                </motion.span>
              ) : active ? (
                <motion.span className="h-6 w-0.5 bg-dex-lens" animate={{ opacity: [1, 0, 1] }}
                  transition={{ duration: 1, repeat: Infinity }} />
              ) : null}
            </div>
          )
        })}
      </div>
      <input
        autoFocus disabled={disabled} value={value} maxLength={length}
        inputMode="numeric" autoComplete="one-time-code" aria-label="Verification code"
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, length))}
        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        className="absolute inset-0 h-full w-full cursor-text opacity-0"
      />
    </div>
  )
}
