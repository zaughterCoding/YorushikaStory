// Part 1 胶片大图灯箱：无遮挡欣赏 35mm 实景全图（与 Part 2 实景灯箱同款交互：点遮罩 / Esc 关闭，← → 换帧）。
// 在 <NatsuArc /> 内挂载一次，由 useNatsuStore.openLightbox(songId) 唤起。
// 灯箱只是「当前帧」的放大视图：显示的帧、ROLL / 帧号边码都取自全局当前曲目，换帧走 stepFrame（遵循胶卷筛选），
// 因此关闭灯箱后放映窗、胶片轨与筛选胶囊始终和灯箱里最后看到的那一帧一致。
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { NATSU_ROLL_LABEL, natsuSongById } from '../../data'
import { framesFor, useNatsuActiveSongId, useNatsuStore } from '../../store/useNatsuStore'
import { DATE_STAMP, FilmImage } from './FilmImage'

export function FilmLightbox() {
  const isOpen = useNatsuStore((s) => s.lightboxSongId !== null)
  const rollFilter = useNatsuStore((s) => s.rollFilter)
  const stepFrame = useNatsuStore((s) => s.stepFrame)
  const close = useNatsuStore((s) => s.closeLightbox)
  const activeId = useNatsuActiveSongId()
  const song = isOpen ? natsuSongById.get(activeId) : undefined
  const closeRef = useRef<HTMLButtonElement>(null)
  const frames = framesFor(rollFilter)
  const i = song ? frames.findIndex((s) => s.id === song.id) : -1
  const hasPrev = i > 0
  const hasNext = i >= 0 && i < frames.length - 1

  // 键盘处理读最新的步进可用性，监听只在开 / 关时绑定
  const navRef = useRef({ hasPrev, hasNext })
  navRef.current = { hasPrev, hasNext }

  useEffect(() => {
    if (!isOpen) return
    const onKey = (e: KeyboardEvent) => {
      // 捕获阶段拦截方向键，避免背后的胶片轨同时步进
      const { hasPrev: p, hasNext: n } = navRef.current
      if (e.key === 'Escape') close()
      else if (e.key === 'ArrowLeft') {
        if (p) stepFrame(-1)
      } else if (e.key === 'ArrowRight') {
        if (n) stepFrame(1)
      } else return
      e.stopImmediatePropagation()
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey, true)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const prevFocus = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = prevOverflow
      prevFocus?.focus?.()
    }
  }, [isOpen, close, stepFrame])

  return (
    <AnimatePresence>
      {song && (
        <motion.div
          key="film-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={`胶片大图：${song.titleJa}`}
          className="fixed inset-0 z-[80] flex flex-col bg-black/90 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          onClick={close}
        >
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label="关闭大图（Esc）"
            className="absolute right-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-10 grid size-10 place-items-center rounded-full bg-white/10 text-white/85 transition hover:bg-white/20 hover:text-white"
          >
            <X className="size-5" />
          </button>
          <div className="flex min-h-0 flex-1 items-center justify-center gap-2 p-3 pt-16 sm:p-8 sm:pt-16">
            <NavButton dir={-1} disabled={!hasPrev} onClick={() => stepFrame(-1)} />
            <motion.figure
              key={song.id}
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              onClick={(e) => e.stopPropagation()}
              className="relative aspect-[3/2] w-full max-w-[min(1400px,calc((100dvh-10rem)*1.5))] overflow-hidden rounded-sm shadow-[0_30px_80px_-20px_rgba(0,0,0,0.9)]"
            >
              <FilmImage song={song} />
              <span aria-hidden className="date-stamp pointer-events-none absolute bottom-3 right-4 font-mono text-[15px] tracking-[0.12em] sm:text-[19px]">
                {DATE_STAMP[song.roll]}
              </span>
            </motion.figure>
            <NavButton dir={1} disabled={!hasNext} onClick={() => stepFrame(1)} />
          </div>
          <div
            className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] text-center text-white/85"
            onClick={(e) => e.stopPropagation()}
          >
            <span className="font-mono text-[11px] tracking-[0.25em] text-white/50">
              ROLL 0{NATSU_ROLL_LABEL[song.roll].no} · ▶{song.frameCode}
              {i >= 0 && (
                <span className="ml-2 text-white/35">
                  {i + 1}/{frames.length}
                </span>
              )}
            </span>
            <span lang="ja" className="font-serif text-base">
              {song.titleJa}
            </span>
            <span className="text-sm text-white/55">{song.titleZh}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function NavButton({ dir, disabled, onClick }: { dir: -1 | 1; disabled: boolean; onClick: () => void }) {
  const Icon = dir < 0 ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
      aria-label={dir < 0 ? '上一帧' : '下一帧'}
      className="grid size-10 shrink-0 place-items-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white disabled:opacity-20 max-sm:hidden"
    >
      <Icon className="size-6" />
    </button>
  )
}
