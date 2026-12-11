// 右上角极简胶囊：显示当前曲目（播放中则显示播放曲目）、迷你音柱与进度；点击展开浮窗。
import { LoaderCircle, Pause, Play } from 'lucide-react'
import { allSongById } from '../../data'
import { useArchiveStore } from '../../store/useArchiveStore'
import { togglePlaySong, usePlayerStore } from '../../store/usePlayerStore'
import { MiniBars } from './Visualizer'

/** 胶囊、手机迷你播放条与浮窗共用：当前显示的曲目、进度与「播放」按钮行为 */
export function useNowPlaying() {
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const playerOpen = useArchiveStore((s) => s.playerOpen)
  const setPlayerOpen = useArchiveStore((s) => s.setPlayerOpen)
  const playing = usePlayerStore((s) => s.playing)
  const loadedSongId = usePlayerStore((s) => s.loadedSongId)
  const loading = usePlayerStore((s) => s.loading)
  const playerError = usePlayerStore((s) => s.error)
  // 进度只取到 0.1%，避免 timeupdate 高频重渲染
  const ratio = usePlayerStore((s) => (s.duration ? Math.round((s.time / s.duration) * 1000) / 1000 : 0))

  const shownId = playing && loadedSongId ? loadedSongId : activeSongId
  const song = shownId ? allSongById.get(shownId) : null
  const isLoaded = !!shownId && loadedSongId === shownId
  const progress = isLoaded ? ratio : 0
  const isPlaying = playing && isLoaded
  const isLoading = loading && isLoaded
  const error = isLoaded ? playerError : null

  const onPlay = () => {
    if (!shownId) return setPlayerOpen(true)
    togglePlaySong(shownId)
  }
  return { song, shownId, isLoaded, progress, playing, isPlaying, isLoading, error, playerOpen, setPlayerOpen, onPlay }
}

export function PlayerCapsule() {
  const { song, progress, playing, isPlaying, isLoading, error, playerOpen, setPlayerOpen, onPlay } = useNowPlaying()

  return (
    <div className="flex w-60 items-center gap-2 rounded-xl border border-veil/10 bg-veil/[0.04] py-1.5 pl-1.5 pr-2 transition hover:border-veil/20 lg:ml-0 lg:w-48 xl:w-60 2xl:w-72">
      <button
        onClick={() => setPlayerOpen(!playerOpen)}
        aria-expanded={playerOpen}
        aria-label="展开播放器"
        title={error ?? undefined}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg px-1.5 py-0.5 text-left"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-veil/[0.06]">
          <MiniBars active={playing} />
        </span>
        <span className="min-w-0 flex-1">
          <span lang="ja" className="block truncate font-serif text-sm text-foam">{song?.titleJa ?? '—'}</span>
          <span className="mt-1.5 block h-0.5 overflow-hidden rounded bg-veil/10">
            <span className="block h-full rounded bg-elma/80 transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
          </span>
        </span>
      </button>
      <button
        onClick={onPlay}
        className="grid size-8 shrink-0 place-items-center rounded-lg text-foam/80 transition hover:bg-veil/10 hover:text-foam"
        aria-label={isPlaying ? '暂停' : '播放'}
      >
        {isLoading ? <LoaderCircle className="size-4 animate-spin" /> : isPlaying ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
      </button>
    </div>
  )
}
