// 意象星图下方的说明区：聚焦意象时展示释义与关联曲目，否则展示当前曲目的意象构成。
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import { motifById, songById, songsByMotif } from '../../data'
import { selectFocusedMotifId, useArchiveStore } from '../../store/useArchiveStore'
import { PERSPECTIVE_COLOR } from '../map/geo'
import { alpha } from '../../theme'

const CATEGORY = { season: '季节', color: '色彩', object: '物象', concept: '概念', emotion: '情感' } as const

export function MotifInfo() {
  const focused = useArchiveStore(selectFocusedMotifId)
  const selectedMotifId = useArchiveStore((s) => s.selectedMotifId)
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const selectMotif = useArchiveStore((s) => s.selectMotif)
  const focusSong = useArchiveStore((s) => s.focusSong)
  const motif = focused ? motifById.get(focused) : null
  const song = activeSongId ? songById.get(activeSongId) : null

  return (
    <div className="border-t border-veil/10 bg-abyss/40 p-3.5">
      <AnimatePresence mode="wait" initial={false}>
        {motif ? (
          <motion.div key={motif.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
            <div className="flex items-center gap-2">
              <span lang="ja" className="font-serif text-base font-semibold text-amy">{motif.labelJa}</span>
              <span className="text-xs text-mist">{motif.labelZh}</span>
              <span className="rounded bg-veil/5 px-1.5 text-[10px] text-mist">{CATEGORY[motif.category]}</span>
              {selectedMotifId === motif.id && (
                <button onClick={() => selectMotif(null)} className="ml-auto text-mist hover:text-foam" aria-label="取消选中意象">
                  <X className="size-4" />
                </button>
              )}
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-foam/75">{motif.descriptionZh}</p>
            <div lang="ja" className="mt-2 flex max-h-24 flex-wrap gap-1 overflow-y-auto">
              {songsByMotif(motif.id).map((s) => (
                <button
                  key={s.id}
                  onClick={() => focusSong(s.id)}
                  className="rounded border px-1.5 py-px font-serif text-[11px] transition hover:bg-veil/5"
                  style={{ borderColor: `${alpha(PERSPECTIVE_COLOR[s.perspective], 0.27)}`, color: PERSPECTIVE_COLOR[s.perspective] }}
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
              <span lang="ja" className="ml-1.5 font-serif text-sm" style={{ color: song ? PERSPECTIVE_COLOR[song.perspective] : undefined }}>
                {song?.titleJa ?? '—'}
              </span>
            </p>
            {song && <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-foam/70">{song.storySummaryZh}</p>}
            <p className="mt-2 text-[11px] text-mist/70">悬停或点击意象，查看它在双专中的回响；拖动节点可重排星图。</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
