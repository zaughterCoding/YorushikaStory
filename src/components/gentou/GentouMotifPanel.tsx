// Part 4 意象星图（复用 d3-force 的 MotifGraphCanvas）+ 详情卡 + 手机端横向意象胶囊条。
// 与 Part 2 / Part 3 共享 id 的意象：星图胶囊带小圆点，详情卡带「跨篇章共通意象」微标。
import { AnimatePresence, motion } from 'framer-motion'
import { Link2, X } from 'lucide-react'
import { gentouMotifById, gentouMotifGraph, gentouSharedMotifParts, gentouSharedMotifIds, gentouSongById, gentouSongsByMotif } from '../../data'
import { useGentouActiveSongId, useGentouMotifFocus, useGentouStore } from '../../store/useGentouStore'
import { alpha } from '../../theme'
import { MotifGraphCanvas } from '../motifs/MotifGraph'

const CATEGORY = {
  season: '季节',
  color: '色彩',
  object: '物象',
  concept: '概念',
  emotion: '情感',
} as const

const songOf = (id: string) => {
  const s = gentouSongById.get(id)
  return s && { titleJa: s.titleJa, color: s.palette[1] }
}

export function SharedMotifBadge({ parts }: { parts: string[] }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-1.5 py-px text-[10px] tracking-wider text-accent"
      style={{ background: alpha('var(--color-accent)', 0.12) }}
      title={`同一意象也出现在 ${parts.join(' / ')}`}
    >
      <Link2 className="size-3" /> 跨篇章共通意象
    </span>
  )
}

export function GentouMotifGraph() {
  const focused = useGentouMotifFocus()
  const selectedMotifId = useGentouStore((s) => s.selectedMotifId)
  const selectMotif = useGentouStore((s) => s.selectMotif)
  const hoverMotif = useGentouStore((s) => s.hoverMotif)
  const focusSong = useGentouStore((s) => s.focusSong)
  const activeSongId = useGentouActiveSongId()
  const activeMotifIds = gentouSongById.get(activeSongId)?.motifIds ?? []
  return (
    <MotifGraphCanvas
      data={gentouMotifGraph}
      songOf={songOf}
      focused={focused}
      selectedMotifId={selectedMotifId}
      activeMotifIds={activeMotifIds}
      activeSongId={activeSongId}
      onSelectMotif={selectMotif}
      onHoverMotif={hoverMotif}
      onSongClick={focusSong}
      markedMotifIds={gentouSharedMotifIds}
      markTitle="跨篇章共通意象：也出现在 Part 2 / Part 3"
    />
  )
}

export function GentouMotifInfo() {
  const focused = useGentouMotifFocus()
  const selectedMotifId = useGentouStore((s) => s.selectedMotifId)
  const selectMotif = useGentouStore((s) => s.selectMotif)
  const focusSong = useGentouStore((s) => s.focusSong)
  const motif = focused ? gentouMotifById.get(focused) : null
  const parts = motif ? gentouSharedMotifParts.get(motif.id) : undefined
  return (
    <div className="border-t border-veil/10 p-4">
      <AnimatePresence mode="wait" initial={false}>
        {motif ? (
          <motion.div key={motif.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span lang="ja" className="font-serif text-base font-semibold text-accent">
                {motif.labelJa}
              </span>
              <span className="text-xs text-mist">{motif.labelZh}</span>
              <span className="rounded bg-veil/5 px-1.5 text-[10px] text-mist">{CATEGORY[motif.category]}</span>
              {selectedMotifId === motif.id && (
                <button onClick={() => selectMotif(null)} className="ml-auto text-mist hover:text-foam" aria-label="取消选中意象">
                  <X className="size-4" />
                </button>
              )}
            </div>
            {parts && (
              <p className="mt-1.5">
                <SharedMotifBadge parts={parts} />
                <span className="ml-1.5 text-[11px] text-mist">亦见于 {parts.join(' · ')}</span>
              </p>
            )}
            <p className="mt-1.5 text-xs leading-relaxed text-foam/75">{motif.descriptionZh}</p>
            <div lang="ja" className="mt-2 flex max-h-24 flex-wrap gap-1 overflow-y-auto">
              {gentouSongsByMotif(motif.id).map((s) => (
                <button
                  key={s.id}
                  onClick={() => focusSong(s.id)}
                  className="rounded border px-1.5 py-px font-serif text-[11px] transition hover:bg-veil/5"
                  style={{
                    borderColor: alpha(s.palette[1], 0.45),
                    color: 'var(--color-foam)',
                  }}
                >
                  {s.titleJa}
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[11px] leading-relaxed text-mist">
            悬停或点击意象，展墙上只保留与它相关的画作；带金点的意象同样出现在 Part 2 / Part 3。
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

/** 手机端：横向意象胶囊条（代替星图抽屉） */
export function GentouMotifChips() {
  const selectedMotifId = useGentouStore((s) => s.selectedMotifId)
  const selectMotif = useGentouStore((s) => s.selectMotif)
  const nodes = [...gentouMotifGraph.nodes].sort((a, b) => b.weight - a.weight)
  return (
    <div className="-mx-4 flex snap-x gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
      {nodes.map((m) => {
        const on = selectedMotifId === m.id
        return (
          <button
            key={m.id}
            onClick={() => selectMotif(m.id)}
            aria-pressed={on}
            className={`relative shrink-0 snap-start rounded-full border px-3 py-1 text-xs transition ${on ? 'border-accent bg-accent text-on-accent' : 'border-veil/15 text-foam/80'}`}
          >
            {m.labelZh}
            {gentouSharedMotifIds.has(m.id) && <span className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-accent" />}
          </button>
        )
      })}
    </div>
  )
}
