// 「盗作与溯源」深度考据画廊：聚合 Part 3 全部互文词条，按类型筛选（全部 / 古典乐致敬 / 文学原型 / 曲目互文）。
// type = both 同时属于「文学原型」与「曲目互文」。
import { motion } from 'framer-motion'
import { useState } from 'react'
import { plagIntertexts } from '../../data'
import { EvidenceCard } from '../../components/plagiarism/EvidenceCard'
import { usePlagActiveSongId } from '../../store/usePlagiarismStore'
import type { Intertextuality } from '../../types'

type Filter = 'all' | 'classical' | 'literature' | 'echo'

const FILTERS: { id: Filter; label: string; en: string; test: (i: Intertextuality) => boolean }[] = [
  { id: 'all', label: '全部', en: 'All', test: () => true },
  { id: 'classical', label: '古典乐致敬', en: 'Classical', test: (i) => i.type === 'classical_homage' || !!i.classicalMusic },
  { id: 'literature', label: '文学原型', en: 'Literature', test: (i) => !!i.literature },
  { id: 'echo', label: '曲目互文', en: 'Song Echo', test: (i) => i.type === 'song_echo' || i.type === 'both' },
]

export function SourcesView() {
  const [filter, setFilter] = useState<Filter>('all')
  const activeSongId = usePlagActiveSongId()
  const f = FILTERS.find((x) => x.id === filter)!
  const list = plagIntertexts.filter(f.test)
  return (
    <div className="mx-auto max-w-[1500px]">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.3em] text-mist">Sources &amp; Provenance</p>
          <h2 className="mt-1 font-serif text-2xl font-semibold tracking-wide max-md:text-xl">盗作与溯源</h2>
          <p className="mt-1 max-w-xl text-sm text-mist">《盗作》偷来的旋律、借来的文学原型，以及两张卡带与 Part 2 之间的回声——共 {plagIntertexts.length} 件证物。</p>
        </div>
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:px-0" role="tablist" aria-label="证物类型">
          {FILTERS.map((x) => {
            const on = x.id === filter
            return (
              <button
                key={x.id}
                role="tab"
                aria-selected={on}
                onClick={() => setFilter(x.id)}
                className={`shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition ${on ? 'border-elma/60 bg-elma/10 text-elma' : 'border-veil/10 text-mist hover:text-foam'}`}
              >
                {x.label}
                <span className="ml-1.5 font-mono text-[11px] opacity-70">{plagIntertexts.filter(x.test).length}</span>
              </button>
            )
          })}
        </div>
      </header>
      <div className="columns-1 gap-4 md:columns-2 2xl:columns-3">
        {list.map((i, n) => (
          <motion.div
            key={`${filter}-${i.id}`}
            className="mb-4 break-inside-avoid"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: Math.min(n, 8) * 0.03 }}
          >
            <EvidenceCard inter={i} activeSongId={activeSongId} anchored />
          </motion.div>
        ))}
      </div>
    </div>
  )
}
