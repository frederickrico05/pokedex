import { TYPE_COLOR } from './lib/types'

export const TypeBadge = ({ t }: { t: string }) => (
  <span
    className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase text-black"
    style={{ background: TYPE_COLOR[t] }}
  >
    {t}
  </span>
)
