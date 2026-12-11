// 播放器浮窗（桌面）/ 底部抽屉（手机）：R2 直链音频 + Web Audio 音波，完整播放控制。
import { AnimatePresence, motion } from 'framer-motion'
import { Archive, LoaderCircle, Pause, Play, SkipBack, SkipForward, Volume1, Volume2, VolumeX, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { albumLabelJa } from '../../data'
import { useIsMobile } from '../../hooks/useMediaQuery'
import { useArchiveStore } from '../../store/useArchiveStore'
import { formatTime, usePlayerStore } from '../../store/usePlayerStore'
import { songColor } from '../map/geo'
import { useNowPlaying } from './PlayerCapsule'
import { Visualizer } from './Visualizer'

export function PlayerPopover() {
  const open = useArchiveStore((s) => s.playerOpen)
  const setOpen = useArchiveStore((s) => s.setPlayerOpen)
  const { song } = useNowPlaying()
  const ref = useRef<HTMLDivElement>(null)
  const isMobile = useIsMobile()

  // Esc 关闭；点击浮窗与胶囊以外区域关闭
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element
      if (!ref.current?.contains(t) && !t.closest('[aria-label="展开播放器"]')) setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  }, [open, setOpen])

  return (
    <AnimatePresence>
      {open && isMobile && (
        // 手机端抽屉的遮罩：点按即关闭（由 pointerdown 外部点击逻辑处理）
        <motion.div
          key="player-scrim"
          aria-hidden
          className="fixed inset-0 z-50 bg-black/30"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        />
      )}
      {open && (
        <motion.div
          key="player-panel"
          ref={ref}
          role="dialog"
          aria-label="播放器"
          initial={isMobile ? { y: '100%' } : { opacity: 0, y: -8, scale: 0.98 }}
          animate={isMobile ? { y: 0 } : { opacity: 1, y: 0, scale: 1 }}
          exit={isMobile ? { y: '100%' } : { opacity: 0, y: -8, scale: 0.98 }}
          transition={isMobile ? { type: 'spring', stiffness: 380, damping: 38 } : { duration: 0.2 }}
          className="glass-panel fixed z-50 overflow-hidden !bg-abyss/90 max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[85dvh] max-md:overflow-y-auto max-md:!rounded-b-none max-md:!rounded-t-3xl max-md:pb-[env(safe-area-inset-bottom)] md:right-3 md:top-[132px] md:w-[min(400px,calc(100vw-1.5rem))] lg:right-8 lg:top-[84px]"
        >
          <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-veil/20 md:hidden" aria-hidden />
          <header className="flex items-start gap-3 border-b border-veil/10 px-4 py-3">
            <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: song ? songColor(song) : '#888' }} />
            <div className="min-w-0 flex-1">
              <p lang="ja" className="truncate font-serif text-base font-semibold text-foam">{song?.titleJa ?? '未选择曲目'}</p>
              <p className="truncate text-xs text-mist">
                {song ? `${song.titleZh} · ${albumLabelJa(song)} #${song.trackNumber}` : ''}
              </p>
            </div>
            <button onClick={() => setOpen(false)} className="text-mist hover:text-foam max-md:grid max-md:size-10 max-md:place-items-center" aria-label="关闭播放器">
              <X className="size-4" />
            </button>
          </header>

          <div className="p-4">{song ? <PlayerPane /> : <p className="text-sm text-mist">在任意展厅选择一首曲目即可收听。</p>}</div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function PlayerPane() {
  const { shownId, isLoaded, isPlaying, isLoading, error, onPlay } = useNowPlaying()
  const time = usePlayerStore((s) => s.time)
  const duration = usePlayerStore((s) => s.duration)
  const seek = usePlayerStore((s) => s.seek)
  const step = usePlayerStore((s) => s.step)
  const pos = isLoaded ? time : 0
  const total = isLoaded ? duration : 0

  return (
    <div className="space-y-3">
      <div className="rounded-lg border border-veil/10 bg-veil/5 px-3 py-2">
        <Visualizer className="h-16" />
      </div>

      <div>
        <input
          type="range"
          min={0}
          max={total || 1}
          step={0.1}
          value={Math.min(pos, total || 1)}
          disabled={!isLoaded || !total}
          onChange={(e) => seek(Number(e.target.value))}
          className="w-full accent-elma disabled:opacity-40 max-md:h-6"
          aria-label="播放进度"
        />
        <div className="flex justify-between font-mono text-[11px] text-mist">
          <span>{formatTime(pos)}</span>
          <span>{formatTime(total)}</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button onClick={() => step(-1, shownId)} className="grid size-9 place-items-center rounded-lg text-foam/80 transition hover:bg-veil/10 hover:text-foam max-md:size-11" aria-label="上一首">
          <SkipBack className="size-4 fill-current" />
        </button>
        <button
          onClick={onPlay}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-elma/90 text-on-accent transition hover:bg-elma"
          aria-label={isPlaying ? '暂停' : '播放'}
        >
          {isLoading ? (
            <LoaderCircle className="size-4 animate-spin" />
          ) : isPlaying ? (
            <Pause className="size-4 fill-current" />
          ) : (
            <Play className="size-4 translate-x-px fill-current" />
          )}
        </button>
        <button onClick={() => step(1, shownId)} className="grid size-9 place-items-center rounded-lg text-foam/80 transition hover:bg-veil/10 hover:text-foam max-md:size-11" aria-label="下一首">
          <SkipForward className="size-4 fill-current" />
        </button>
        <VolumeControl />
      </div>

      <p className="flex min-h-4 items-center gap-1.5 text-xs" role="status" aria-live="polite">
        {error ? (
          <span className="flex items-center gap-1.5 font-medium text-accent">
            <Archive className="size-3.5 shrink-0" />
            {error}
          </span>
        ) : isLoading ? (
          <span className="text-mist">正在从归档调取音源…</span>
        ) : null}
      </p>
    </div>
  )
}

function VolumeControl() {
  const volume = usePlayerStore((s) => s.volume)
  const muted = usePlayerStore((s) => s.muted)
  const setVolume = usePlayerStore((s) => s.setVolume)
  const toggleMute = usePlayerStore((s) => s.toggleMute)
  const shown = muted ? 0 : volume
  const Icon = shown === 0 ? VolumeX : shown < 0.5 ? Volume1 : Volume2
  return (
    <div className="ml-auto flex items-center gap-1.5">
      <button onClick={toggleMute} className="grid size-9 place-items-center rounded-lg text-foam/80 transition hover:bg-veil/10 hover:text-foam max-md:size-11" aria-label={muted ? '取消静音' : '静音'}>
        <Icon className="size-4" />
      </button>
      {/* 移动端系统音量键即可调节（iOS 也不允许网页改音量），只保留静音 */}
      <input
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={shown}
        onChange={(e) => setVolume(Number(e.target.value))}
        className="w-20 accent-elma max-md:hidden"
        aria-label="音量"
      />
    </div>
  )
}
