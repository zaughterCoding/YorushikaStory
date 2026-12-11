// 播放器浮窗（桌面）/ 底部抽屉（手机）：R2 直链音频 + Web Audio 音波，完整播放控制、播放模式与本展厅播放队列。
import { AnimatePresence, motion } from 'framer-motion'
import {
  Archive,
  ArrowUpRight,
  ListMusic,
  ListOrdered,
  LoaderCircle,
  Pause,
  Play,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume1,
  Volume2,
  VolumeX,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { arcById } from '../../config/arcs'
import { albumLabelJa, songsInArc, type AnySong } from '../../data'
import { useIsMobile } from '../../hooks/useMediaQuery'
import { useArchiveStore } from '../../store/useArchiveStore'
import { formatTime, PLAY_MODE_LABEL, usePlayerStore, type PlayMode } from '../../store/usePlayerStore'
import { jumpToSong } from '../../utils/navigateToItem'
import { songColor } from '../map/geo'
import { useNowPlaying } from './PlayerCapsule'
import { RerecordingStrip } from './RerecordingCompare'
import { MiniBars, Visualizer } from './Visualizer'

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

  const arc = song ? arcById.get(song.arc) : undefined
  const goToGallery = () => {
    if (!song) return
    jumpToSong(song.id)
    setOpen(false)
  }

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
          className="glass-panel fixed z-50 overflow-hidden overscroll-contain !bg-abyss/90 max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[85dvh] max-md:overflow-y-auto max-md:!rounded-b-none max-md:!rounded-t-3xl max-md:pb-[env(safe-area-inset-bottom)] md:right-3 md:top-[132px] md:max-h-[calc(100dvh-148px)] md:w-[min(400px,calc(100vw-1.5rem))] md:overflow-y-auto lg:right-8 lg:top-[84px] lg:max-h-[calc(100dvh-100px)]"
        >
          <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-veil/20 md:hidden" aria-hidden />
          <header className="flex items-start gap-3 border-b border-veil/10 px-4 py-3">
            <span className="mt-1.5 size-2 shrink-0 rounded-full" style={{ background: song ? songColor(song) : '#888' }} />
            <div className="min-w-0 flex-1">
              <p lang="ja" title={song?.titleJa} className="truncate font-serif text-base font-semibold text-foam">
                {song?.titleJa ?? '未选择曲目'}
              </p>
              <p className="truncate text-xs text-mist">{song ? `${song.titleZh} · ${albumLabelJa(song)} #${song.trackNumber}` : ''}</p>
            </div>
            {song && (
              <button
                type="button"
                onClick={goToGallery}
                title={arc ? `前往 Part ${arc.partNumber} · ${arc.titleZh}，聚焦这首曲目` : '前往展厅'}
                aria-label={`前往展厅：${song.titleJa}`}
                className="mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-full border border-veil/15 px-2.5 py-1 text-[11px] text-foam/80 transition hover:border-veil/30 hover:bg-veil/[0.06] hover:text-foam max-md:h-9 max-md:px-3"
              >
                前往展厅
                <ArrowUpRight className="size-3.5" />
              </button>
            )}
            <button onClick={() => setOpen(false)} className="mt-1 text-mist hover:text-foam max-md:mt-0 max-md:grid max-md:size-9 max-md:place-items-center" aria-label="关闭播放器">
              <X className="size-4" />
            </button>
          </header>

          <div className="p-4">{song ? <PlayerPane song={song} /> : <p className="text-sm text-mist">在任意展厅选择一首曲目即可收听。</p>}</div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

const MODE_ICON: Record<PlayMode, LucideIcon> = { arc: ListMusic, 'repeat-one': Repeat1, 'shuffle-all': Shuffle }
const MODE_HINT: Record<PlayMode, string> = {
  arc: '在本展厅内按曲序续播，篇章最后一首播完即停',
  'repeat-one': '当前曲目播完后从头重播',
  'shuffle-all': '播完后从六间展厅的全部曲目中随机漫游',
}

const iconBtn =
  'grid size-9 shrink-0 place-items-center rounded-lg text-foam/80 transition hover:bg-veil/10 hover:text-foam max-md:size-11'

function PlayerPane({ song }: { song: AnySong }) {
  const { shownId, isLoaded, isPlaying, isLoading, error, onPlay } = useNowPlaying()
  const time = usePlayerStore((s) => s.time)
  const duration = usePlayerStore((s) => s.duration)
  const seek = usePlayerStore((s) => s.seek)
  const step = usePlayerStore((s) => s.step)
  const playMode = usePlayerStore((s) => s.playMode)
  const cyclePlayMode = usePlayerStore((s) => s.cyclePlayMode)
  const [queueOpen, setQueueOpen] = useState(false)
  const pos = isLoaded ? time : 0
  const total = isLoaded ? duration : 0
  const ModeIcon = MODE_ICON[playMode]
  const modeLabel = PLAY_MODE_LABEL[playMode]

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

      <div className="flex items-center gap-1.5 max-md:gap-1">
        <button onClick={() => step(-1, shownId)} className={iconBtn} aria-label="上一首">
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
        <button onClick={() => step(1, shownId)} className={iconBtn} aria-label="下一首">
          <SkipForward className="size-4 fill-current" />
        </button>
        <span aria-hidden className="mx-0.5 h-5 w-px bg-veil/10" />
        <button
          onClick={cyclePlayMode}
          className={`${iconBtn} ${playMode !== 'arc' ? '!text-elma' : ''}`}
          aria-label={`播放模式：${modeLabel}（点击切换）`}
          title={`${modeLabel} · ${MODE_HINT[playMode]}`}
        >
          <ModeIcon className="size-4" />
        </button>
        <button
          onClick={() => setQueueOpen((v) => !v)}
          className={`${iconBtn} ${queueOpen ? 'bg-veil/10 !text-foam' : ''}`}
          aria-label={queueOpen ? '收起播放队列' : '展开播放队列'}
          aria-expanded={queueOpen}
          aria-controls="player-queue"
          title="播放队列"
        >
          <ListOrdered className="size-4" />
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
        ) : (
          <span className="text-mist/80">{modeLabel}</span>
        )}
      </p>

      <RerecordingStrip songId={song.id} />

      <AnimatePresence initial={false}>
        {queueOpen && (
          <motion.div
            key="queue"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <Queue song={song} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** 播放队列：当前曲目所属篇章的完整曲目单；点击即播放并同步叙事焦点 */
function Queue({ song }: { song: AnySong }) {
  const list = songsInArc(song.arc)
  const arc = arcById.get(song.arc)
  const loadedSongId = usePlayerStore((s) => s.loadedSongId)
  const playing = usePlayerStore((s) => s.playing)
  const playSongAt = usePlayerStore((s) => s.playSongAt)
  const listRef = useRef<HTMLOListElement>(null)

  // 展开 / 换篇章时把当前曲目滚到列表中央（只滚动列表自身，不牵动页面）
  useEffect(() => {
    const box = listRef.current
    const el = box?.querySelector<HTMLElement>('[data-current]')
    if (!box || !el) return
    const top = el.offsetTop - box.clientHeight / 2 + el.clientHeight / 2
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    box.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' })
  }, [song.arc, song.id])

  const play = (id: string) => {
    void playSongAt(id)
    useArchiveStore.setState({ activeSongId: id })
  }

  return (
    <section id="player-queue" aria-label="播放队列" className="border-t border-veil/10 pt-3">
      <p className="mb-2 flex items-baseline justify-between gap-2 text-[11px] text-mist">
        <span className="tracking-[0.2em]">播放队列 · QUEUE</span>
        <span className="truncate">
          {arc ? `Part ${arc.partNumber} ${arc.titleZh}` : ''} · {list.length} 首
        </span>
      </p>
      <ol ref={listRef} className="relative max-h-[min(16rem,38dvh)] space-y-0.5 overflow-y-auto overscroll-contain scroll-smooth pr-1">
        {list.map((s, i) => {
          const current = s.id === song.id
          const live = s.id === loadedSongId && playing
          return (
            <li key={s.id} data-current={current || undefined}>
              <button
                type="button"
                onClick={() => play(s.id)}
                aria-current={current ? 'true' : undefined}
                className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition max-md:py-2 ${
                  current ? 'bg-veil/[0.08]' : 'hover:bg-veil/[0.05]'
                }`}
              >
                <span className="grid w-6 shrink-0 place-items-center font-mono text-[11px] text-mist">
                  {live ? <MiniBars active /> : String(i + 1).padStart(2, '0')}
                </span>
                <span className="min-w-0 flex-1">
                  <span lang="ja" className={`block truncate font-serif text-[13px] ${current ? 'text-foam' : 'text-foam/85'}`}>
                    {s.titleJa}
                  </span>
                  <span className="block truncate text-[11px] text-mist">{s.titleZh}</span>
                </span>
                {current && <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ background: songColor(s) }} />}
              </button>
            </li>
          )
        })}
      </ol>
    </section>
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
      <button onClick={toggleMute} className={iconBtn} aria-label={muted ? '取消静音' : '静音'}>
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
