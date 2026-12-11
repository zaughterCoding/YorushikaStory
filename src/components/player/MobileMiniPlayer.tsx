// 手机端（< md）吸底迷你播放条：悬浮在底部导航上方。点击整条展开播放器抽屉，右侧按钮播放 / 暂停。
import { LoaderCircle, Pause, Play } from 'lucide-react'
import { songColor } from '../map/geo'
import { TAB_BAR_H } from '../layout/MobileTabBar'
import { useNowPlaying } from './PlayerCapsule'
import { MiniBars } from './Visualizer'

export const MINI_PLAYER_H = 52

/** withTabBar=false（Home 大厅无底部导航）时贴底悬浮 */
export function MobileMiniPlayer({ withTabBar = true }: { withTabBar?: boolean }) {
  const { song, progress, playing, isPlaying, isLoading, error, playerOpen, setPlayerOpen, onPlay } = useNowPlaying()
  return (
    <div
      className="glass-panel fixed inset-x-2 z-40 flex items-center gap-1 overflow-hidden !rounded-xl px-1.5 md:hidden"
      style={{ bottom: `calc(${withTabBar ? TAB_BAR_H + 6 : 10}px + env(safe-area-inset-bottom))`, height: MINI_PLAYER_H }}
    >
      {/* 进度细线 */}
      <span className="absolute inset-x-0 bottom-0 h-0.5 bg-veil/5">
        <span className="block h-full bg-elma/80 transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
      </span>
      {/* aria-label 与桌面胶囊一致：播放器抽屉的「点外部关闭」会放行它 */}
      <button
        onClick={() => setPlayerOpen(!playerOpen)}
        aria-expanded={playerOpen}
        aria-label="展开播放器"
        className="flex h-full min-w-0 flex-1 items-center gap-2.5 px-1.5 text-left"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-veil/[0.06]">
          <MiniBars active={playing} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            {song && <span className="size-1.5 shrink-0 rounded-full" style={{ background: songColor(song) }} />}
            <span lang="ja" className="truncate font-serif text-sm text-foam">{song?.titleJa ?? '—'}</span>
          </span>
          <span className="block truncate text-[11px] text-mist">
            {song ? `${song.titleZh} · ${error ?? (isLoading ? '正在调取音源…' : '点按展开播放器')}` : '尚未选择曲目'}
          </span>
        </span>
      </button>
      <button
        onClick={onPlay}
        className="grid size-10 shrink-0 place-items-center rounded-full text-foam transition active:bg-veil/10"
        aria-label={isPlaying ? '暂停' : '播放'}
      >
        {isLoading ? <LoaderCircle className="size-5 animate-spin" /> : isPlaying ? <Pause className="size-5 fill-current" /> : <Play className="size-5 fill-current" />}
      </button>
    </div>
  )
}
