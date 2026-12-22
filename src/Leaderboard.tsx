import { PageHeader } from './components/ui'
import { useT } from './lib/i18n'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { supabase } from './lib/supabase'
import { Splash } from './Pokeball'

type Row = { username: string; team: string | null; caught: number; shiny: number }
const TEAM: Record<string, string> = { mystic: '#3b82f6', valor: '#ef4444', instinct: '#facc15' }

export default function Leaderboard() {
  const t = useT()
  const board = useQuery({
    queryKey: ['leaderboard'], enabled: !!supabase,
    queryFn: async () => {
      const { data, error } = await supabase!.from('leaderboard').select('*')
        .order('caught', { ascending: false }).order('shiny', { ascending: false }).limit(100)
      if (error) throw error
      return data as Row[]
    },
  })

  return (
    <div className="mx-auto max-w-2xl p-4">
      <PageHeader title={t('nav.leaderboard')} />
      {board.isPending && <Splash />}
      {board.isError && <p className="text-sm text-red-500">The leaderboard isn't available yet.</p>}
      {board.data?.length === 0 && <p className="text-sm text-dex-text/60">No trainers yet. Be the first.</p>}
      <ol className="space-y-2">
        {board.data?.map((r, i) => (
          <motion.li key={r.username} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
            transition={{ delay: Math.min(i, 12) * 0.04 }} className="flex items-center gap-3 rounded-2xl bg-dex-panel p-3">
            <span className="w-8 text-sm font-bold text-dex-lens">{['🥇', '🥈', '🥉'][i] ?? i + 1}</span>
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: TEAM[r.team ?? ''] ?? '#666' }} />
            <span className="min-w-0 flex-1 truncate font-bold">{r.username}</span>
            <span className="text-right text-xs text-dex-text/60">{r.caught} caught<br />{r.shiny} shiny</span>
          </motion.li>
        ))}
      </ol>
      <p className="mt-4 text-center text-xs text-dex-text/40">
        Self-reported. <Link to="/profile" className="text-dex-lens">Join from your profile.</Link>
      </p>
    </div>
  )
}
