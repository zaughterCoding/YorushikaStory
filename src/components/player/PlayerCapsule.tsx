// 右上角极简胶囊：显示当前曲目（本地播放中则显示播放曲目）、迷你音柱与进度；点击展开浮窗。
import { Pause, Play } from 'lucide-react'
import { allSongById } from '../../data'
import { useArchiveStore } from '../../store/useArchiveStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import { MiniBars } from './Visualizer'

/** 胶囊与手机迷你播放条共用：当前显示的曲目、进度与「播放」按钮行为 */
export function useNowPlaying() {
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const playerOpen = useArchiveStore((s) => s.playerOpen)
  const setPlayerOpen = useArchiveStore((s) => s.setPlayerOpen)
  const { playing, loadedSongId, time, duration, tracks, toggle, playSong } = usePlayerStore()

  const shownId = playing && loadedSongId ? loadedSongId : activeSongId
  const song = shownId ? allSongById.get(shownId) : null
  const hasLocal = !!(shownId && tracks[shownId])
  const progress = hasLocal && loadedSongId === shownId && duration ? time / duration : 0
  const isPlaying = playing && loadedSongId === shownId

  // 已挂载本地音频：直接播放 / 暂停；否则打开播放器（B 站 / 本地导入）
  const onPlay = () => {
    if (!shownId || !hasLocal) return setPlayerOpen(true)
    if (loadedSongId === shownId) void toggle()
    else void playSong(shownId)
  }
  return { song, shownId, hasLocal, progress, playing, isPlaying, playerOpen, setPlayerOpen, onPlay }
}

export function PlayerCapsule() {
  const { song, shownId, hasLocal, progress, playing, playerOpen, setPlayerOpen, onPlay } = useNowPlaying()
  const { loadedSongId } = usePlayerStore()

  return (
    <div className="flex w-60 items-center gap-2 rounded-xl border border-veil/10 bg-veil/[0.04] py-1.5 pl-1.5 pr-2 transition hover:border-veil/20 lg:ml-0 lg:w-48 xl:w-60 2xl:w-72">
      <button
        onClick={() => setPlayerOpen(!playerOpen)}
        aria-expanded={playerOpen}
        aria-label="展开播放器"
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
        aria-label={hasLocal ? (playing && loadedSongId === shownId ? '暂停' : '播放本地音频') : '打开播放器'}
        title={hasLocal ? undefined : '打开播放器（B 站 / 本地音频）'}
      >
        {playing && loadedSongId === shownId ? <Pause className="size-4 fill-current" /> : <Play className="size-4 fill-current" />}
      </button>
    </div>
  )
}
