// Part 5 意象星图（复用 d3-force 的 MotifGraphCanvas）+ 详情卡 + 手机端横向意象胶囊条。
// 与 Part 2~4 共享 id 的意象：星图胶囊带小圆点，详情卡带「跨篇章共通意象」微标。
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { nininMotifById, nininMotifGraph, nininSharedMotifParts, nininSongById, nininSongsByMotif } from '../../data'
import { useNininActiveSongId, useNininMotifFocus, useNininStore } from '../../store/useNininStore'
import { SharedMotifBadge } from '../gentou/GentouMotifPanel'
import { MotifGraphCanvas } from '../motifs/MotifGraph'
import { PERSPECTIVE_META } from './meta'

const CATEGORY = { season: '季节', color: '色彩', object: '物象', concept: '概念', emotion: '情感' } as const
const SHARED_IDS: ReadonlySet<string> = new Set(nininSharedMotifParts.keys())

const songOf = (id: string) => {
  const s = nininSongById.get(id)
  return s && { titleJa: s.titleJa, color: PERSPECTIVE_META[s.perspective].color }
}

export function NininMotifGraph() {
  const focused = useNininMotifFocus()
  const selectedMotifId = useNininStore((s) => s.selectedMotifId)
  const selectMotif = useNininStore((s) => s.selectMotif)
  const hoverMotif = useNininStore((s) => s.hoverMotif)
  const focusSong = useNininStore((s) => s.focusSong)
  const activeSongId = useNininActiveSongId()
  return (
    <MotifGraphCanvas
      data={nininMotifGraph}
      songOf={songOf}
      focused={focused}
      selectedMotifId={selectedMotifId}
      activeMotifIds={nininSongById.get(activeSongId)?.motifIds ?? []}
      activeSongId={activeSongId}
      onSelectMotif={selectMotif}
      onHoverMotif={hoverMotif}
      onSongClick={focusSong}
      markedMotifIds={SHARED_IDS}
      markTitle="跨篇章共通意象：也出现在 Part 2 ~ Part 4"
    />
  )
}

export function NininMotifInfo() {
  const focused = useNininMotifFocus()
  const selectedMotifId = useNininStore((s) => s.selectedMotifId)
  const selectMotif = useNininStore((s) => s.selectMotif)
  const focusSong = useNininStore((s) => s.focusSong)
  const motif = focused ? nininMotifById.get(focused) : null
  const parts = motif ? nininSharedMotifParts.get(motif.id) : undefined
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
            <MotifSongs motifId={motif.id} onPick={focusSong} />
          </motion.div>
        ) : (
          <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[11px] leading-relaxed text-mist">
            悬停或点击意象查看释义与相关曲目；带小圆点的意象同样出现在 Part 2 ~ Part 4。
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

function MotifSongs({ motifId, onPick }: { motifId: string; onPick: (id: string) => void }) {
  return (
    <div lang="ja" className="mt-2 flex max-h-24 flex-wrap gap-1 overflow-y-auto">
      {nininSongsByMotif(motifId).map((s) => (
        <button
          key={s.id}
          onClick={() => onPick(s.id)}
          className="rounded border px-1.5 py-px font-serif text-[11px] text-foam transition hover:bg-veil/5"
          style={{ borderColor: `color-mix(in oklab, ${PERSPECTIVE_META[s.perspective].color} 45%, transparent)` }}
        >
          {s.titleJa}
        </button>
      ))}
    </div>
  )
}

/** 手机 / 窄屏：横向意象胶囊条（代替星图），选中后在下方展开释义 */
export function NininMotifChips() {
  const selectedMotifId = useNininStore((s) => s.selectedMotifId)
  const selectMotif = useNininStore((s) => s.selectMotif)
  const focusSong = useNininStore((s) => s.focusSong)
  const nodes = [...nininMotifGraph.nodes].sort((a, b) => b.weight - a.weight)
  const motif = selectedMotifId ? nininMotifById.get(selectedMotifId) : null
  return (
    <div>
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
              {SHARED_IDS.has(m.id) && <span className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-accent" />}
            </button>
          )
        })}
      </div>
      <AnimatePresence initial={false}>
        {motif && (
          <motion.div
            key={motif.id}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <p className="mt-2 text-xs leading-relaxed text-foam/75">{motif.descriptionZh}</p>
            <MotifSongs motifId={motif.id} onPick={focusSong} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
