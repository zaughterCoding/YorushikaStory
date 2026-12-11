// Part 1 子视图「意象萌芽」：聚合全部考据词条，按 跨篇章伏笔 / 文学原型 / 曲目互文 筛选，
// 凸显 Part 1 作为夜鹿宇宙起点、向 Part 2~5 抛出的伏笔脉络。
import { motion } from 'framer-motion'
import { BookOpen, Orbit, Repeat2, Sprout } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { OriginCard } from '../../components/natsukusa/OriginCard'
import { isCrossArc } from '../../components/natsukusa/meta'
import { arcById } from '../../config/arcs'
import { allSongById, natsuIntertexts, natsuSongById } from '../../data'
import { useTheme } from '../../theme'
import { useNatsuStore, type NatsuOriginFilter } from '../../store/useNatsuStore'
import type { Intertextuality } from '../../types'

const MATCH: Record<NatsuOriginFilter, (i: Intertextuality) => boolean> = {
  all: () => true,
  cross: isCrossArc,
  literature: (i) => !!i.literature,
  echo: (i) => !isCrossArc(i) && i.type === 'song_echo',
}

const FILTERS: { id: NatsuOriginFilter; label: string; icon: LucideIcon; hint: string }[] = [
  { id: 'all', label: '全部', icon: Sprout, hint: '两卷夏日胶片里萌芽的全部意象考据——夜鹿宇宙的起点' },
  { id: 'cross', label: '跨篇章伏笔', icon: Orbit, hint: '在 Part 2 ~ Part 5 再录、回收或回响的伏笔，点击芯片前往对应展厅' },
  { id: 'literature', label: '文学原型', icon: BookOpen, hint: '宫泽贤治与希区柯克：早期曲目借来的文学与电影原型' },
  { id: 'echo', label: '曲目互文', icon: Repeat2, hint: '两张迷你专辑内部的首尾闭环、镜像与连击' },
]

/** 跨篇章伏笔按落点篇章统计：Part 2 ×1 · Part 3 ×2 … */
const ECHO_TARGETS = (() => {
  const count = new Map<string, number>()
  for (const i of natsuIntertexts.filter(isCrossArc))
    for (const r of i.references) {
      const s = !natsuSongById.has(r.songId) ? allSongById.get(r.songId) : undefined
      if (s) count.set(s.arc, (count.get(s.arc) ?? 0) + 1)
    }
  return [...count].map(([arcId, n]) => ({ arc: arcById.get(arcId)!, n })).sort((a, b) => a.arc.partNumber - b.arc.partNumber)
})()

export function OriginsView() {
  const filter = useNatsuStore((s) => s.originFilter)
  const setFilter = useNatsuStore((s) => s.setOriginFilter)
  const theme = useTheme()
  const list = natsuIntertexts.filter(MATCH[filter])
  const current = FILTERS.find((f) => f.id === filter)!
  return (
    <div className="mx-auto max-w-[1400px]">
      <header className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div>
          <p className="font-mono text-[11px] tracking-[0.3em] text-accent">ORIGINS & ECHOES</p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-foam max-md:text-xl">
            意象萌芽 <span lang="ja" className="ml-1 text-base font-normal text-mist">意象の萌芽</span>
          </h1>
          <p className="mt-1 text-sm text-mist">{current.hint}</p>
        </div>
        <div role="radiogroup" aria-label="考据筛选" className="flex flex-wrap gap-1.5 md:ml-auto">
          {FILTERS.map(({ id, label, icon: Icon }) => {
            const on = filter === id
            const n = natsuIntertexts.filter(MATCH[id]).length
            return (
              <button
                key={id}
                role="radio"
                aria-checked={on}
                onClick={() => setFilter(id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition ${
                  on ? 'border-accent bg-accent text-on-accent' : 'border-veil/15 text-foam/75 hover:border-veil/30 hover:text-foam'
                }`}
              >
                <Icon className="size-3.5" />
                {label}
                <span className={`text-[11px] tabular-nums ${on ? 'opacity-75' : 'text-mist'}`}>{n}</span>
              </button>
            )
          })}
        </div>
      </header>

      {/* 伏笔落点总览：一条从 Part 1 射向各展厅的时间线 */}
      {(filter === 'all' || filter === 'cross') && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-veil/10 bg-deep/50 px-3 py-2 text-[12px]">
          <span className="font-mono tracking-wider text-accent">PART 1 ▶</span>
          {ECHO_TARGETS.map(({ arc, n }) => {
            const c = theme === 'light' ? arc.accentColorLight : arc.accentColorDark
            return (
              <span key={arc.id} className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5" style={{ background: `color-mix(in oklab, ${c} 12%, transparent)`, color: c }}>
                <span className="size-1.5 rounded-full" style={{ background: c }} />
                Part {arc.partNumber} {arc.titleZh}
                <span className="font-mono text-[10.5px] opacity-75">×{n}</span>
              </span>
            )
          })}
        </div>
      )}

      <motion.div
        key={filter}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="mt-4 columns-1 gap-4 md:columns-2 2xl:columns-3"
      >
        {list.map((i) => (
          <div key={i.id} className="break-inside-avoid pb-4">
            <OriginCard inter={i} />
          </div>
        ))}
      </motion.div>
    </div>
  )
}
