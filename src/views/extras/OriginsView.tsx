// Part 6 子视图「联动与出处」：聚合全部考据词条，按 文学原型 / 影视动画联动 / 致敬与跨篇 筛选。
// 顶部一条「跨篇落点」总览：拾遗馆的谱系考据分别回响到了哪几间展厅。
import { motion } from 'framer-motion'
import { BookOpen, Clapperboard, Library, Orbit } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { ExtraOriginCard } from '../../components/extras/ExtraOriginCard'
import { arcById } from '../../config/arcs'
import { allSongById, extraIntertexts, extraSongById } from '../../data'
import { useExtrasStore, type ExtrasOriginFilter } from '../../store/useExtrasStore'
import { useTheme } from '../../theme'
import type { Intertextuality } from '../../types'

const MATCH: Record<ExtrasOriginFilter, (i: Intertextuality) => boolean> = {
  all: () => true,
  literature: (i) => i.type === 'literature',
  tie_in: (i) => i.type === 'tie_in',
  tribute_cross: (i) => i.type === 'tribute' || i.type === 'cross_arc',
}

const FILTERS: { id: ExtrasOriginFilter; label: string; icon: LucideIcon; hint: string }[] = [
  { id: 'all', label: '全部', icon: Library, hint: '每张拾遗单曲背后的文学原型、联动作品、致敬对象与跨篇章谱系' },
  { id: 'literature', label: '文学原型', icon: BookOpen, hint: '太宰治与庄子：联动单曲里依然没有缺席的文学锚点' },
  { id: 'tie_in', label: '影视动画联动', icon: Clapperboard, hint: '为动画与剧场版写下的歌，如何贴合作品又保留夜鹿自己的叙事' },
  { id: 'tribute_cross', label: '致敬与跨篇', icon: Orbit, hint: '三首官方致敬翻唱，以及回响到 Part 1 ~ Part 5 的意象谱系；点击芯片前往对应展厅' },
]

/** 跨篇落点：拾遗馆考据引用到的其他展厅曲目，按篇章统计 */
const ECHO_TARGETS = (() => {
  const count = new Map<string, number>()
  for (const i of extraIntertexts)
    for (const r of i.references) {
      const s = !extraSongById.has(r.songId) ? allSongById.get(r.songId) : undefined
      if (s) count.set(s.arc, (count.get(s.arc) ?? 0) + 1)
    }
  return [...count].map(([arcId, n]) => ({ arc: arcById.get(arcId)!, n })).sort((a, b) => a.arc.partNumber - b.arc.partNumber)
})()

export function OriginsView() {
  const filter = useExtrasStore((s) => s.originFilter)
  const setFilter = useExtrasStore((s) => s.setOriginFilter)
  const theme = useTheme()
  const list = extraIntertexts.filter(MATCH[filter])
  const current = FILTERS.find((f) => f.id === filter)!
  return (
    <div className="mx-auto max-w-[1400px]">
      <header className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div>
          <p className="font-mono text-[11px] tracking-[0.3em] text-accent">TIE-INS & ORIGINS</p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-foam max-md:text-xl">
            联动与出处 <span lang="ja" className="ml-1 text-base font-normal text-mist">タイアップと出典</span>
          </h1>
          <p className="mt-1 text-sm text-mist">{current.hint}</p>
        </div>
        <div role="radiogroup" aria-label="考据筛选" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:ml-auto md:flex-wrap md:px-0">
          {FILTERS.map(({ id, label, icon: Icon }) => {
            const on = filter === id
            const n = extraIntertexts.filter(MATCH[id]).length
            return (
              <button
                key={id}
                role="radio"
                aria-checked={on}
                onClick={() => setFilter(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition ${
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

      {(filter === 'all' || filter === 'tribute_cross') && (
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-veil/10 bg-deep/50 px-3 py-2 text-[12px]">
          <span className="font-mono tracking-wider text-accent">PART 6 ▶</span>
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
            <ExtraOriginCard inter={i} />
          </div>
        ))}
      </motion.div>
    </div>
  )
}
