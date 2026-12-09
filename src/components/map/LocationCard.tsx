// 地图左上角的地点考据卡：随当前地点切换。
import { AnimatePresence, motion } from 'framer-motion'
import { BadgeCheck, CircleHelp, MapPin } from 'lucide-react'
import { letterById, locationById, songById } from '../../data'
import { useArchiveStore } from '../../store/useArchiveStore'
import { PERSPECTIVE_COLOR } from './geo'
import { alpha } from '../../theme'

export function LocationCard() {
  const activeLocationId = useArchiveStore((s) => s.activeLocationId)
  const activeLetterId = useArchiveStore((s) => s.activeLetterId)
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const selectSong = useArchiveStore((s) => s.selectSong)
  const loc = activeLocationId ? locationById.get(activeLocationId) : null
  const letter = letterById.get(activeLetterId)

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={loc?.id ?? 'offmap'}
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -10 }}
        transition={{ duration: 0.3 }}
        className="pointer-events-auto w-[min(20rem,calc(100%-4rem))] rounded-xl border border-veil/10 bg-abyss/75 p-3.5 shadow-xl backdrop-blur-md"
      >
        {loc ? (
          <>
            <div className="flex items-center gap-2 text-[11px] text-mist">
              <MapPin className="size-3.5" />
              <span>{loc.region}</span>
              <span
                className={`ml-auto inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${
                  loc.confidence === 'verified' ? 'bg-emerald-400/10 text-emerald-300' : 'bg-veil/10 text-mist'
                }`}
                title={loc.confidence === 'verified' ? '已考证' : '推定坐标'}
              >
                {loc.confidence === 'verified' ? <BadgeCheck className="size-3" /> : <CircleHelp className="size-3" />}
                {loc.confidence === 'verified' ? '已考证' : '推定'}
              </span>
            </div>
            <h3 className="mt-1.5 font-serif text-[15px] font-semibold leading-snug text-foam">{loc.nameZh}</h3>
            <p className="text-[11px] text-mist">{loc.nameEn}</p>
            <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-foam/75 lg:line-clamp-4">{loc.significanceZh}</p>
            <div lang="ja" className="mt-2.5 flex flex-wrap gap-1.5">
              {loc.relatedSongIds.map((id) => {
                const s = songById.get(id)!
                const c = PERSPECTIVE_COLOR[s.perspective]
                const on = id === activeSongId
                return (
                  <button
                    key={id}
                    onClick={() => selectSong(id)}
                    className="rounded-md border px-1.5 py-0.5 font-serif text-[11px] transition hover:bg-veil/5"
                    style={{ borderColor: `${alpha(c, on ? 0.8 : 0.27)}`, color: on ? c : `${alpha(c, 0.8)}`, background: on ? `${alpha(c, 0.1)}` : undefined }}
                  >
                    {s.titleJa}
                  </button>
                )
              })}
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 text-[11px] text-mist">
              <MapPin className="size-3.5" /> 地图之外
            </div>
            <h3 className="mt-1.5 font-serif text-[15px] font-semibold text-amy">日本 · 关町</h3>
            <p className="mt-2 text-xs leading-relaxed text-foam/75">
              {letter?.dateLabel}：艾米退掉公寓、带着吉他踏上飞往瑞典的单程旅途。拖动时间轴，跟随他抵达北欧。
            </p>
          </>
        )}
      </motion.div>
    </AnimatePresence>
  )
}
