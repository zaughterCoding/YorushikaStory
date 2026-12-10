// 卡带自白导览：浮动导览卡（桌面右下角 / 手机底部抽屉），逐站切换卡带面、章节与曲目，背后的展厅同步联动。
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Compass, Play, X } from 'lucide-react'
import { useEffect } from 'react'
import { plagChapterById, plagIntertextById, plagSongById } from '../../data'
import { plagTourStops } from '../../data/arcs/plagiarism/tourStops'
import { useIsMobile } from '../../hooks/useMediaQuery'
import { playPlagSong, usePlagiarismStore } from '../../store/usePlagiarismStore'
import { SIDE_COLOR } from '../map/geo'
import { MINI_PLAYER_H } from '../player/MobileMiniPlayer'
import { EvidenceCard } from './EvidenceCard'
import { PLAG_TAB_BAR_H } from './PlagMobileTabBar'

export function TourButton() {
  const startTour = usePlagiarismStore((s) => s.startTour)
  return (
    <button
      onClick={startTour}
      title="卡带自白导览（5 站，约 2 分钟）"
      aria-label="开启故事导览"
      className="flex h-10 items-center gap-1.5 rounded-xl border border-veil/10 bg-veil/[0.04] px-3 text-sm text-foam/85 transition hover:border-veil/20 hover:text-foam max-md:w-10 max-md:justify-center max-md:px-0 md:h-[52px]"
    >
      <Compass className="size-4 text-accent" />
      <span className="hidden whitespace-nowrap font-serif xl:inline">故事导览</span>
    </button>
  )
}

export function PlagTourCard() {
  const index = usePlagiarismStore((s) => s.tourIndex)
  const go = usePlagiarismStore((s) => s.goTourStop)
  const end = usePlagiarismStore((s) => s.endTour)
  const isMobile = useIsMobile()

  useEffect(() => {
    if (index === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') end()
      if (e.key === 'ArrowRight' && index < plagTourStops.length - 1) go(index + 1)
      if (e.key === 'ArrowLeft' && index > 0) go(index - 1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, go, end])

  const stop = index === null ? null : plagTourStops[index]
  const chapter = stop && plagChapterById.get(stop.chapterId)
  const song = stop && plagSongById.get(stop.songId)
  const inter = stop?.intertextId ? plagIntertextById.get(stop.intertextId) : undefined
  const c = stop ? SIDE_COLOR[stop.side] : undefined
  const last = index === plagTourStops.length - 1

  return (
    <AnimatePresence>
      {stop && chapter && song && (
        <motion.aside
          key="plag-tour"
          role="dialog"
          aria-label={`卡带自白导览 第 ${index! + 1} 站：${stop.titleZh}`}
          initial={isMobile ? { y: '100%' } : { opacity: 0, y: 16 }}
          animate={isMobile ? { y: 0 } : { opacity: 1, y: 0 }}
          exit={isMobile ? { y: '100%' } : { opacity: 0, y: 16 }}
          transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          className="glass-panel fixed z-[45] flex flex-col overflow-hidden !bg-deep/95 max-md:inset-x-2 max-md:max-h-[62dvh] max-md:!rounded-2xl md:bottom-6 md:right-6 md:max-h-[calc(100dvh-8rem)] md:w-[420px]"
          style={isMobile ? { bottom: `calc(${PLAG_TAB_BAR_H + MINI_PLAYER_H + 12}px + env(safe-area-inset-bottom))` } : undefined}
        >
          {/* 进度：5 段磁带 */}
          <div className="flex gap-1 px-4 pt-3">
            {plagTourStops.map((s, i) => (
              <button
                key={s.id}
                onClick={() => go(i)}
                className="h-1.5 flex-1 rounded-full transition"
                style={{ background: i <= index! ? SIDE_COLOR[s.side] : 'color-mix(in oklab, var(--color-veil) 12%, transparent)' }}
                aria-label={`第 ${i + 1} 站：${s.titleZh}`}
              />
            ))}
          </div>
          <header className="flex items-start gap-3 px-4 pt-3">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase tracking-[0.25em]" style={{ color: c }}>
                Stop {index! + 1} / {plagTourStops.length} · {stop.kickerZh}
              </p>
              <h3 className="mt-0.5 font-serif text-lg font-semibold leading-snug text-foam">{stop.titleZh}</h3>
            </div>
            <button onClick={end} className="grid size-8 place-items-center rounded-lg text-mist hover:bg-veil/[0.06] hover:text-foam" aria-label="结束导览">
              <X className="size-4" />
            </button>
          </header>

          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
            <p className="mt-2 text-[14px] leading-[1.85] text-foam/85">{stop.narrationZh}</p>
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-veil/10 px-3 py-2">
              <span className="text-[11px] text-mist">📖 {chapter.eraLabel}</span>
              <span lang="ja" className="min-w-0 flex-1 truncate font-serif text-sm" style={{ color: c }}>
                ♪ {song.titleJa}
              </span>
              <button
                onClick={() => playPlagSong(song.id)}
                className="grid size-8 shrink-0 place-items-center rounded-full text-on-accent"
                style={{ background: c }}
                aria-label={`播放「${song.titleJa}」`}
              >
                <Play className="size-3.5 translate-x-px fill-current" />
              </button>
            </div>
            {inter && (
              <div className="mt-3">
                <EvidenceCard inter={inter} activeSongId={song.id} compact />
              </div>
            )}
          </div>

          <footer className="flex items-center justify-between border-t border-veil/10 px-3 py-2">
            <button
              onClick={() => go(index! - 1)}
              disabled={index === 0}
              className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-sm text-mist transition hover:text-foam disabled:opacity-30"
            >
              <ChevronLeft className="size-4" /> 上一站
            </button>
            <button
              onClick={() => (last ? end() : go(index! + 1))}
              className="inline-flex h-9 items-center gap-1 rounded-full px-4 font-serif text-sm text-on-accent transition hover:brightness-110"
              style={{ background: c }}
            >
              {last ? '结束导览，自由探索' : index === 3 ? '翻面到 Side B' : '下一站'}
              {!last && <ChevronRight className="size-4" />}
            </button>
          </footer>
        </motion.aside>
      )}
    </AnimatePresence>
  )
}
