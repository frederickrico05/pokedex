import { motion, useReducedMotion } from 'motion/react'

export function Pokeball({ size = 96, spin = false }: { size?: number; spin?: boolean }) {
  // Small logos in the header stay still; only the big hero ball bobs.
  const still = useReducedMotion() || (size < 48 && !spin)
  return (
    <motion.div
      aria-hidden
      animate={still ? undefined : spin ? { rotate: 360 } : { y: [-6, 6, -6], rotate: [-6, 6, -6] }}
      transition={{ duration: spin ? 0.9 : 3.5, repeat: Infinity, ease: spin ? 'linear' : 'easeInOut' }}
      className={`relative rounded-full border-[#111] ${size < 48 ? 'border-[3px]' : 'border-[5px] shadow-[0_10px_40px_rgba(227,53,13,0.45)]'}`}
      style={{
        width: size, height: size,
        background: 'linear-gradient(#e3350d 0 46%, #111 46% 54%, #fff 54%)',
      }}
    >
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[5px] border-[#111] bg-white"
        style={{ width: size * 0.3, height: size * 0.3 }}
      >
        <div className="m-auto mt-[22%] h-[40%] w-[40%] rounded-full bg-dex-lens/30" />
      </div>
    </motion.div>
  )
}

export const Splash = () => (
  <div className="grid min-h-screen place-items-center" role="status" aria-label="Loading">
    <Pokeball spin />
  </div>
)
