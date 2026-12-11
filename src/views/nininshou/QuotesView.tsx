// Part 5 子视图「引用与互文」：聚合全部考据词条，按 文学引用 / 跨篇章回响 / 曲目互文 筛选。
import { motion } from 'framer-motion'
import { BookOpen, Link2, Music2, Quote } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { CitationCard } from '../../components/nininshou/CitationCard'
import { nininIntertexts } from '../../data'
import { useNininStore, type NininQuoteFilter } from '../../store/useNininStore'
import type { Intertextuality } from '../../types'

const MATCH: Record<NininQuoteFilter, (i: Intertextuality) => boolean> = {
  all: () => true,
  literature: (i) => !!i.literature,
  cross: (i) => i.arc === 'cross-arc',
  echo: (i) => i.arc !== 'cross-arc' && (i.type === 'song_echo' || i.type === 'both'),
}

const FILTERS: { id: NininQuoteFilter; label: string; icon: LucideIcon; hint: string }[] = [
  { id: 'all', label: '全部', icon: Quote, hint: '《二人称》围绕「引用」织起的全部考据' },
  { id: 'literature', label: '文学引用', icon: BookOpen, hint: '宫泽贤治、萩原朔太郎、夏目漱石与古希腊哲学：少年借来的文学之镜' },
  { id: 'cross', label: '跨篇章回响', icon: Link2, hint: '与 Part 2 ~ Part 4 遥相呼应的曲目，点击芯片前往对应展厅' },
  { id: 'echo', label: '曲目互文', icon: Music2, hint: '专辑内部首尾、前后的彼此回应' },
]

export function QuotesView() {
  const filter = useNininStore((s) => s.quoteFilter)
  const setFilter = useNininStore((s) => s.setQuoteFilter)
  const list = nininIntertexts.filter(MATCH[filter])
  const current = FILTERS.find((f) => f.id === filter)!
  return (
    <div className="mx-auto max-w-[1400px]">
      <header className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div>
          <p className="text-[11px] tracking-[0.25em] text-[var(--redpen)]">QUOTATIONS & ECHOES</p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-foam max-md:text-xl">引用与互文</h1>
          <p className="mt-1 text-sm text-mist">{current.hint}</p>
        </div>
        <div role="radiogroup" aria-label="考据筛选" className="flex flex-wrap gap-1.5 md:ml-auto">
          {FILTERS.map(({ id, label, icon: Icon }) => {
            const on = filter === id
            const n = nininIntertexts.filter(MATCH[id]).length
            return (
              <button
                key={id}
                role="radio"
                aria-checked={on}
                onClick={() => setFilter(id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition ${
                  on ? 'border-foam bg-foam text-abyss' : 'border-veil/15 text-foam/75 hover:border-veil/30 hover:text-foam'
                }`}
              >
                <Icon className="size-3.5" />
                {label}
                <span className={`text-[11px] tabular-nums ${on ? 'opacity-70' : 'text-mist'}`}>{n}</span>
              </button>
            )
          })}
        </div>
      </header>

      <motion.div
        key={filter}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mt-3 columns-1 gap-5 md:columns-2 2xl:columns-3"
      >
        {list.map((i, n) => (
          <div key={i.id} className="break-inside-avoid pb-3 pt-1">
            <CitationCard inter={i} index={n} anchored />
          </div>
        ))}
      </motion.div>
    </div>
  )
}
