// 互文 / 考据卡片上的一键试听：轻量的播放 / 暂停按钮 + 可选的时间戳跳转徽章（▶ 02:14）。
// 点击不会冒泡到外层卡片：卡片本身的「选中 / 聚焦曲目」行为保持不变。
import { LoaderCircle, Pause, Play } from 'lucide-react'
import type { KeyboardEvent, MouseEvent } from 'react'
import { formatStamp, songTitle, usePlayerStore } from '../../store/usePlayerStore'

const stop = (e: MouseEvent | KeyboardEvent) => e.stopPropagation()

/** 播放 / 暂停：正在播放这一首 → 暂停；已加载且暂停在中途 → 继续；否则从 timestampSec（若有）处起播 */
function togglePlay(songId: string, timestampSec: number | null | undefined) {
  const { loadedSongId, playing, time, toggle, playSongAt } = usePlayerStore.getState()
  if (loadedSongId === songId && (playing || time > 0)) return void toggle()
  void playSongAt(songId, timestampSec ?? null)
}

interface Props {
  songId: string
  timestampSec?: number | null
  /** 按钮着色（默认跟随主题强调色） */
  color?: string
  className?: string
}

/** 播放按钮 + 时间戳徽章（时间戳为 null 时不渲染徽章） */
export function ReferencePlay({ songId, timestampSec = null, color, className = '' }: Props) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 ${className}`} onClick={stop} onKeyDown={stop}>
      {timestampSec != null && <TimestampBadge songId={songId} sec={timestampSec} />}
      <PlayToggle songId={songId} timestampSec={timestampSec} color={color} />
    </span>
  )
}

export function PlayToggle({ songId, timestampSec = null, color }: { songId: string; timestampSec?: number | null; color?: string }) {
  const isPlaying = usePlayerStore((s) => s.playing && s.loadedSongId === songId)
  const isLoading = usePlayerStore((s) => s.loading && s.loadedSongId === songId)
  const title = songTitle(songId)
  const label = isPlaying ? `暂停《${title}》` : `试听《${title}》`
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        togglePlay(songId, timestampSec)
      }}
      onKeyDown={stop}
      aria-label={label}
      aria-pressed={isPlaying}
      title={label}
      className={`grid size-6 shrink-0 place-items-center rounded-full border transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
        isPlaying ? 'border-transparent text-on-accent' : 'border-veil/15 bg-veil/[0.04] text-foam/75 hover:border-veil/30 hover:text-foam'
      }`}
      style={isPlaying ? { background: color ?? 'var(--color-accent)' } : color ? { color } : undefined}
    >
      {isLoading ? (
        <LoaderCircle className="size-3 animate-spin" />
      ) : isPlaying ? (
        <Pause className="size-2.5 fill-current" />
      ) : (
        <Play className="size-2.5 translate-x-px fill-current" />
      )}
    </button>
  )
}

/** 时间戳跳转徽章：从该秒起播（同一首已在播放则直接跳转） */
export function TimestampBadge({ songId, sec }: { songId: string; sec: number }) {
  const stamp = formatStamp(sec)
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        void usePlayerStore.getState().playSongAt(songId, sec)
      }}
      onKeyDown={stop}
      title={`从 ${stamp} 处播放《${songTitle(songId)}》`}
      aria-label={`从 ${stamp} 处播放《${songTitle(songId)}》`}
      className="inline-flex items-center gap-0.5 rounded bg-veil/[0.06] px-1.5 py-0.5 font-mono text-[10px] leading-none text-mist transition hover:bg-veil/[0.12] hover:text-foam focus-visible:outline-2 focus-visible:outline-accent"
    >
      <span aria-hidden className="text-[8px]">▶</span>
      {stamp}
    </button>
  )
}
