// Part 1 意象星图（复用 d3-force 的 MotifGraphCanvas）+ 详情卡 + 手机端横向意象胶囊条。
// 与 Part 2~5 共享 id 的意象：星图胶囊带小圆点，详情卡带「跨篇章共通意象」微标。
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { natsuMotifById, natsuMotifGraph, natsuSharedMotifParts, natsuSongById, natsuSongsByMotif } from '../../data'
import { useNatsuActiveSongId, useNatsuMotifFocus, useNatsuStore } from '../../store/useNatsuStore'
import { SharedMotifBadge } from '../gentou/GentouMotifPanel'
import { MotifGraphCanvas } from '../motifs/MotifGraph'
import { ROLL_COLOR } from './meta'

const CATEGORY = { season: '季节', color: '色彩', object: '物象', concept: '概念', emotion: '情感' } as const
const SHARED_IDS: ReadonlySet<string> = new Set(natsuSharedMotifParts.keys())

const songOf = (id: string) => {
  const s = natsuSongById.get(id)
  return s && { titleJa: s.titleJa, color: ROLL_COLOR[s.roll] }
}

export function NatsuMotifGraph() {
  const focused = useNatsuMotifFocus()
  const selectedMotifId = useNatsuStore((s) => s.selectedMotifId)
  const selectMotif = useNatsuStore((s) => s.selectMotif)
  const hoverMotif = useNatsuStore((s) => s.hoverMotif)
  const focusSong = useNatsuStore((s) => s.focusSong)
  const activeSongId = useNatsuActiveSongId()
  return (
    <MotifGraphCanvas
      data={natsuMotifGraph}
      songOf={songOf}
      focused={focused}
      selectedMotifId={selectedMotifId}
      activeMotifIds={natsuSongById.get(activeSongId)?.motifIds ?? []}
      activeSongId={activeSongId}
      onSelectMotif={selectMotif}
      onHoverMotif={hoverMotif}
      onSongClick={focusSong}
      markedMotifIds={SHARED_IDS}
      markTitle="跨篇章共通意象：也出现在 Part 2 ~ Part 5"
    />
  )
}

export function NatsuMotifInfo() {
  const focused = useNatsuMotifFocus()
  const selectedMotifId = useNatsuStore((s) => s.selectedMotifId)
  const selectMotif = useNatsuStore((s) => s.selectMotif)
  const motif = focused ? natsuMotifById.get(focused) : null
  const parts = motif ? natsuSharedMotifParts.get(motif.id) : undefined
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
            <MotifSongs motifId={motif.id} />
          </motion.div>
        ) : (
          <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[11px] leading-relaxed text-mist">
            悬停或点击意象查看释义与相关胶片帧；带小圆点的意象同样出现在 Part 2 ~ Part 5。
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

function MotifSongs({ motifId }: { motifId: string }) {
  const focusSong = useNatsuStore((s) => s.focusSong)
  return (
    <div lang="ja" className="mt-2 flex max-h-24 flex-wrap gap-1 overflow-y-auto">
      {natsuSongsByMotif(motifId).map((s) => (
        <button
          key={s.id}
          onClick={() => focusSong(s.id)}
          className="rounded border px-1.5 py-px font-serif text-[11px] text-foam transition hover:bg-veil/5"
          style={{ borderColor: `color-mix(in oklab, ${ROLL_COLOR[s.roll]} 45%, transparent)` }}
        >
          {s.titleJa}
        </button>
      ))}
    </div>
  )
}

/** 手机 / 窄屏：横向意象胶囊条（代替星图），选中后在下方展开释义 */
export function NatsuMotifChips() {
  const selectedMotifId = useNatsuStore((s) => s.selectedMotifId)
  const selectMotif = useNatsuStore((s) => s.selectMotif)
  const nodes = [...natsuMotifGraph.nodes].sort((a, b) => b.weight - a.weight)
  const motif = selectedMotifId ? natsuMotifById.get(selectedMotifId) : null
  const parts = motif ? natsuSharedMotifParts.get(motif.id) : undefined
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
              className={`relative shrink-0 snap-start rounded-full border px-3 py-1 text-xs transition ${on ? 'border-accent bg-accent/15 text-accent' : 'border-veil/10 bg-deep/60 text-foam/80'}`}
            >
              <span lang="ja">{m.labelJa}</span>
              <span className="ml-1 text-[10.5px] text-mist">{m.labelZh}</span>
              {SHARED_IDS.has(m.id) && <span aria-hidden className="absolute -right-0.5 -top-0.5 size-1.5 rounded-full bg-accent" />}
            </button>
          )
        })}
      </div>
      <AnimatePresence initial={false}>
        {motif && (
          <motion.div
            key={motif.id}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-2 rounded-xl border border-veil/10 bg-deep/60 p-3">
              {parts && <SharedMotifBadge parts={parts} />}
              <p className="mt-1 text-xs leading-relaxed text-foam/75">{motif.descriptionZh}</p>
              <MotifSongs motifId={motif.id} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
