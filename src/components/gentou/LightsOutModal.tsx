// Part 4 · 熄灯赏画：美术馆暗室。展厅熄灯，只留当前幻灯画幅与一圈按 palette 着色的柔光；
// 画框下是极简展签，底部是一条细播放带（可拖动进度 / 上一幅 / 播放 / 下一幅 / 关闭）。
// 打开期间键盘：Esc 关闭，← / → 切换画幅（捕获阶段拦截，避免背后的展墙重复切换），Space 播放 / 暂停本幅。
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react'
import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { gentouArtworkBySong, gentouSongById } from '../../data'
import { useGallerySongs, useGentouActiveSongId, useGentouPlaying, useGentouStore } from '../../store/useGentouStore'
import { togglePlaySong, usePlayerStore } from '../../store/usePlayerStore'
import { LanternPlate } from './LanternPlate'
import { pad2 } from './PlateLabel'

const fmt = (s: number) => (Number.isFinite(s) && s > 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00')

export function LightsOutModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return createPortal(<AnimatePresence>{open && <Darkroom onClose={onClose} />}</AnimatePresence>, document.body)
}

function Darkroom({ onClose }: { onClose: () => void }) {
  const reduce = useReducedMotion()
  const list = useGallerySongs()
  const activeId = useGentouActiveSongId()
  const focusSong = useGentouStore((s) => s.focusSong)
  const song = gentouSongById.get(activeId)!
  const art = gentouArtworkBySong.get(song.id)
  const playing = useGentouPlaying(song.id)
  const index = list.findIndex((s) => s.id === activeId)
  const closeRef = useRef<HTMLButtonElement>(null)

  const step = (d: number) => {
    const next = list[index + d]
    if (!next) return
    // 投映中切画：新画幅接着放，保持「看哪幅听哪幅」
    const wasPlaying = usePlayerStore.getState().playing
    focusSong(next.id)
    if (wasPlaying) togglePlaySong(next.id)
  }
  const handlers = useRef({ step, onClose, songId: song.id })
  handlers.current = { step, onClose, songId: song.id }

  // 捕获阶段处理键盘：先于展墙与全站快捷键，并阻止它们再处理同一次按键
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      const t = e.target as HTMLElement | null
      const onSlider = t?.getAttribute('role') === 'slider'
      if (e.key === 'Escape') handlers.current.onClose()
      else if (!onSlider && e.key === 'ArrowLeft') handlers.current.step(-1)
      else if (!onSlider && e.key === 'ArrowRight') handlers.current.step(1)
      else if ((e.key === ' ' || e.code === 'Space') && !t?.closest('button,[role="slider"]')) togglePlaySong(handlers.current.songId)
      else return
      e.preventDefault()
      e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', onKey, true)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const prevFocus = document.activeElement as HTMLElement | null
    closeRef.current?.focus({ preventScroll: true })
    return () => {
      window.removeEventListener('keydown', onKey, true)
      document.body.style.overflow = prevOverflow
      prevFocus?.focus?.({ preventScroll: true })
    }
  }, [])

  const [c0, c1, c2] = song.palette
  const fade = { duration: reduce ? 0 : 0.45 }

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`熄灯赏画 · ${song.titleJa}`}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#0a0a0c]/96 text-[#ece8e1]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={fade}
    >
      {/* 按画作配色着色的环境柔光 */}
      <motion.div
        key={`glow-${song.id}`}
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 55% 45% at 50% 42%, color-mix(in oklab, ${c2} 26%, transparent) 0%, color-mix(in oklab, ${c1} 14%, transparent) 45%, transparent 75%), radial-gradient(ellipse 90% 70% at 50% 110%, color-mix(in oklab, ${c0} 10%, transparent), transparent 70%)`,
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: reduce ? 0 : 1.2 }}
      />

      <div className="relative flex min-h-0 flex-1 flex-col items-center justify-center px-4 pb-2 pt-10 max-md:pt-6">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={song.id}
            className="flex w-full flex-col items-center"
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.35 }}
          >
            {/* 宽度同时受视口宽、高约束：4:3 画幅 + 展签 + 播放带都能放进一屏 */}
            <div className="w-full" style={{ maxWidth: 'min(92vw, calc((100dvh - 300px) * 4 / 3), 980px)' }}>
              <LanternPlate song={song} size="lg" active isPlaying={playing} className="shadow-[0_40px_80px_-30px_rgb(0_0_0/0.9)]" />
            </div>

            {/* 展签 */}
            <div className="mt-5 max-w-xl text-center max-md:mt-4">
              <p className="font-mono text-[10px] tracking-[0.35em] text-white/40">No.{pad2(song.trackNumber)}</p>
              <h2 lang="ja" className="mt-1 font-serif text-xl tracking-wide text-white/90 max-md:text-lg">
                {song.titleJa}
              </h2>
              <p className="mt-0.5 text-xs text-white/55">{song.titleZh}</p>
              {art && (
                <p className="mt-2 text-[11px] leading-relaxed text-white/45">
                  对照名画《{art.artworkTitleZh}》 · {art.artistZh}
                  <span className="max-sm:hidden"> · {art.year}</span>
                </p>
              )}
              {song.releaseType === 'artbook_only' && (
                <span className="mt-2.5 inline-block border border-white/15 px-2 py-px text-[10px] tracking-[0.3em] text-white/50">画集限定展品</span>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 极简播放带 */}
      <div className="relative mx-auto w-full max-w-2xl px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2">
        <Scrubber songId={song.id} />
        <div className="mt-3 flex items-center justify-center gap-3 text-white/70">
          <StripButton label="上一幅" disabled={index <= 0} onClick={() => step(-1)}>
            <ChevronLeft className="size-5" />
          </StripButton>
          <button
            type="button"
            onClick={() => togglePlaySong(song.id)}
            aria-label={playing ? '暂停' : '播放这幅画'}
            className="grid size-11 place-items-center rounded-full border border-white/20 text-white/90 transition hover:border-white/50 hover:bg-white/5 focus-visible:outline-1 focus-visible:outline-white/60"
          >
            {playing ? <Pause className="size-4" fill="currentColor" /> : <Play className="size-4 translate-x-px" fill="currentColor" />}
          </button>
          <StripButton label="下一幅" disabled={index >= list.length - 1} onClick={() => step(1)}>
            <ChevronRight className="size-5" />
          </StripButton>
          <span className="ml-2 font-mono text-[10px] text-white/35 max-sm:hidden">
            {index + 1} / {list.length}
          </span>
        </div>
      </div>

      <button
        ref={closeRef}
        type="button"
        onClick={onClose}
        aria-label="关闭熄灯赏画（Esc）"
        className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs text-white/55 transition hover:bg-white/5 hover:text-white/90 focus-visible:outline-1 focus-visible:outline-white/60"
      >
        <kbd className="rounded border border-white/20 px-1 font-sans text-[10px] max-sm:hidden">Esc</kbd>
        <X className="size-4" />
      </button>
    </motion.div>
  )
}

function StripButton({ label, disabled, onClick, children }: { label: string; disabled: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="grid size-9 place-items-center rounded-full transition hover:bg-white/5 hover:text-white disabled:opacity-25 focus-visible:outline-1 focus-visible:outline-white/60"
    >
      {children}
    </button>
  )
}

/** 细进度条：仅当本幅是当前载入曲目时可拖动 */
function Scrubber({ songId }: { songId: string }) {
  const loaded = usePlayerStore((s) => s.loadedSongId === songId)
  const time = usePlayerStore((s) => (s.loadedSongId === songId ? s.time : 0))
  const duration = usePlayerStore((s) => (s.loadedSongId === songId ? s.duration : 0))
  const seek = usePlayerStore((s) => s.seek)
  const ready = loaded && duration > 0
  const ratio = ready ? Math.min(1, time / duration) : 0

  const seekAt = (e: ReactPointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    seek(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * duration)
  }

  return (
    <div className="flex items-center gap-3 font-mono text-[10px] text-white/40">
      <span className="w-8 text-right">{fmt(ready ? time : 0)}</span>
      <div
        role="slider"
        tabIndex={ready ? 0 : -1}
        aria-label="播放进度"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(ready ? time : 0)}
        aria-disabled={!ready}
        onPointerDown={(e) => {
          if (!ready) return
          e.currentTarget.setPointerCapture(e.pointerId)
          seekAt(e)
        }}
        onPointerMove={(e) => ready && e.currentTarget.hasPointerCapture(e.pointerId) && seekAt(e)}
        onKeyDown={(e) => {
          if (!ready) return
          if (e.key === 'ArrowLeft') seek(Math.max(0, time - 5))
          else if (e.key === 'ArrowRight') seek(Math.min(duration, time + 5))
          else return
          e.preventDefault()
        }}
        className={`group relative h-4 flex-1 touch-none ${ready ? 'cursor-pointer' : 'cursor-default'} focus-visible:outline-none`}
      >
        <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/15 transition-[height] group-hover:h-0.5" />
        <span className="absolute left-0 top-1/2 h-px -translate-y-1/2 bg-white/70 transition-[height] group-hover:h-0.5" style={{ width: `${ratio * 100}%` }} />
        {ready && (
          <span
            className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
            style={{ left: `${ratio * 100}%` }}
          />
        )}
      </div>
      <span className="w-8">{fmt(ready ? duration : 0)}</span>
    </div>
  )
}
