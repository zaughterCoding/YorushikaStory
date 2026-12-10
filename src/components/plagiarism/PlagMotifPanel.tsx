// Part 3 意象星图（复用 d3-force 的 MotifGraphCanvas）+ 详情卡。
// 与 Part 2 共享 id 的意象：星图胶囊右上角小圆点，详情卡带「跨篇章共通意象」微标，并列出 Part 2 中的同名意象。
import { AnimatePresence, motion } from 'framer-motion'
import { Link2, X } from 'lucide-react'
import { motifById, plagMotifById, plagMotifGraph, plagSongById, plagSongsByMotif, sharedMotifIds, songsByMotif } from '../../data'
import { usePlagActiveSongId, usePlagiarismStore } from '../../store/usePlagiarismStore'
import { alpha } from '../../theme'
import { SIDE_COLOR } from '../map/geo'
import { MotifGraphCanvas } from '../motifs/MotifGraph'

const CATEGORY = { season: '季节', color: '色彩', object: '物象', concept: '概念', emotion: '情感' } as const

const songOf = (id: string) => {
  const s = plagSongById.get(id)
  return s && { titleJa: s.titleJa, color: SIDE_COLOR[s.side] }
}

export function usePlagMotifFocus() {
  const hovered = usePlagiarismStore((s) => s.hoveredMotifId)
  const selected = usePlagiarismStore((s) => s.selectedMotifId)
  return hovered ?? selected
}

export function PlagMotifGraph() {
  const focused = usePlagMotifFocus()
  const selectedMotifId = usePlagiarismStore((s) => s.selectedMotifId)
  const selectMotif = usePlagiarismStore((s) => s.selectMotif)
  const hoverMotif = usePlagiarismStore((s) => s.hoverMotif)
  const focusSong = usePlagiarismStore((s) => s.focusSong)
  const activeSongId = usePlagActiveSongId()
  const activeMotifIds = (activeSongId && plagSongById.get(activeSongId)?.motifIds) || []
  return (
    <MotifGraphCanvas
      data={plagMotifGraph}
      songOf={songOf}
      focused={focused}
      selectedMotifId={selectedMotifId}
      activeMotifIds={activeMotifIds}
      activeSongId={activeSongId}
      onSelectMotif={selectMotif}
      onHoverMotif={hoverMotif}
      onSongClick={focusSong}
      markedMotifIds={sharedMotifIds}
      markTitle="跨篇章共通意象：也出现在 Part 2 · 时空书信"
    />
  )
}

export function SharedMotifBadge() {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-1.5 py-px text-[10px] tracking-wider text-accent"
      style={{ background: alpha('var(--color-accent)', 0.12) }}
      title="同一意象也出现在 Part 2 · 时空书信"
    >
      <Link2 className="size-3" /> 跨篇章共通意象
    </span>
  )
}

export function PlagMotifInfo() {
  const focused = usePlagMotifFocus()
  const selectedMotifId = usePlagiarismStore((s) => s.selectedMotifId)
  const selectMotif = usePlagiarismStore((s) => s.selectMotif)
  const focusSong = usePlagiarismStore((s) => s.focusSong)
  const activeSongId = usePlagActiveSongId()
  const motif = focused ? plagMotifById.get(focused) : null
  const song = activeSongId ? plagSongById.get(activeSongId) : null

  return (
    <div className="border-t border-veil/10 bg-abyss/40 p-3.5">
      <AnimatePresence mode="wait" initial={false}>
        {motif ? (
          <motion.div key={motif.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span lang="ja" className="font-serif text-base font-semibold text-elma">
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
            {sharedMotifIds.has(motif.id) && (
              <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-mist">
                <SharedMotifBadge />
                <span>
                  Part 2 中亦作「<span lang="ja">{motifById.get(motif.id)?.labelJa}</span>」· {songsByMotif(motif.id).length} 首
                </span>
              </p>
            )}
            <p className="mt-1.5 text-xs leading-relaxed text-foam/75">{motif.descriptionZh}</p>
            <div lang="ja" className="mt-2 flex max-h-24 flex-wrap gap-1 overflow-y-auto">
              {plagSongsByMotif(motif.id).map((s) => (
                <button
                  key={s.id}
                  onClick={() => focusSong(s.id)}
                  className="rounded border px-1.5 py-px font-serif text-[11px] transition hover:bg-veil/5"
                  style={{ borderColor: alpha(SIDE_COLOR[s.side], 0.35), color: SIDE_COLOR[s.side] }}
                >
                  {s.titleJa}
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div key="song" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            <p className="text-xs text-mist">
              当前曲目
              <span lang="ja" className="ml-1.5 font-serif text-sm" style={{ color: song ? SIDE_COLOR[song.side] : undefined }}>
                {song?.titleJa ?? '—'}
              </span>
            </p>
            {song && <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-foam/70">{song.storySummaryZh}</p>}
            <p className="mt-2 text-[11px] text-mist/70">悬停或点击意象查看它在 A / B 两面的回响；带金点的意象同样出现在 Part 2。</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
