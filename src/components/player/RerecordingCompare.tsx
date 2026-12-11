// 跨时代重录 A/B 对照：首页陈列架（RerecordingShelf）与播放器浮窗内的切听条（RerecordingStrip）。
// 在同一对曲目的两版之间切换时，带着当前进度跳到另一版的同一时刻。
import { ArrowLeftRight, ArrowUpRight, Pause, Play } from 'lucide-react'
import { arcById } from '../../config/arcs'
import {
  findRerecording,
  RERECORDING_PAIRS,
  rerecordingSong,
  type RerecordingPair,
  type RerecordingSide,
  type RerecordingVersion,
} from '../../data/rerecordings'
import { useArchiveStore } from '../../store/useArchiveStore'
import { formatTime, usePlayerStore } from '../../store/usePlayerStore'
import { jumpToSong } from '../../utils/navigateToItem'
import { useArcAccent } from '../layout/ArcSwitcher'

/** 切到目标版本：若同一对的另一版正在加载且已有进度，则同步到相同时刻 */
function switchTo(pair: RerecordingPair, targetId: string) {
  const { loadedSongId, time, toggle, playSongAt } = usePlayerStore.getState()
  if (loadedSongId === targetId) {
    void toggle()
    return
  }
  const fromPair = loadedSongId === pair.a.songId || loadedSongId === pair.b.songId
  void playSongAt(targetId, fromPair && time > 0 ? time : null)
  useArchiveStore.setState({ activeSongId: targetId })
}

export function RerecordingShelf() {
  return (
    <section aria-labelledby="rerecording-shelf-title" className="pt-16 lg:pt-24">
      <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.32em] text-mist">
        <span className="h-px w-8 bg-mist/50" aria-hidden />
        Time Comparison
      </p>
      <h2 id="rerecording-shelf-title" className="mt-4 font-serif text-[28px] font-medium tracking-[0.06em] text-foam sm:text-4xl">
        重录曲目 · A/B 时空对照
      </h2>
      <p className="mt-3 max-w-xl text-[13px] leading-relaxed text-mist">
        同一首歌，在不同的年份被重新录下。播放其中一版时切到另一版，会从同一秒继续——听见时间在同一处留下的两道刻痕。
      </p>
      <ul className="mt-8 grid gap-px overflow-hidden rounded-2xl border border-veil/10 bg-veil/10 md:grid-cols-2 lg:grid-cols-3">
        {RERECORDING_PAIRS.map((p) => (
          <PairCard key={p.id} pair={p} />
        ))}
      </ul>
    </section>
  )
}

function PairCard({ pair }: { pair: RerecordingPair }) {
  return (
    <li className="flex flex-col bg-deep/80 p-6 sm:p-7 [[data-theme=dark]_&]:bg-deep/60">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <h3 lang="ja" className="font-serif text-[22px] font-medium leading-snug tracking-wide text-foam">
            {pair.titleJa}
          </h3>
          <p className="mt-0.5 text-sm text-foam/70">{pair.titleZh}</p>
        </div>
        <span className="mt-1 shrink-0 rounded-full border border-veil/15 px-2.5 py-0.5 font-mono text-[10.5px] text-mist">
          {pair.spanZh}
        </span>
      </div>
      <p className="mt-4 text-[12.5px] leading-[1.85] text-mist">{pair.curatorialNoteZh}</p>
      <div className="mt-5 grid gap-2 md:mt-auto md:pt-5">
        <Deck pair={pair} side="A" v={pair.a} />
        <Deck pair={pair} side="B" v={pair.b} />
      </div>
    </li>
  )
}

function Deck({ pair, side, v }: { pair: RerecordingPair; side: RerecordingSide; v: RerecordingVersion }) {
  const loaded = usePlayerStore((s) => s.loadedSongId === v.songId)
  const playing = usePlayerStore((s) => s.loadedSongId === v.songId && s.playing)
  const time = usePlayerStore((s) => (s.loadedSongId === v.songId ? s.time : 0))
  const song = rerecordingSong(v)
  const arc = song ? arcById.get(song.arc) : undefined
  const accent = useArcAccent()
  const color = arc ? accent(arc) : undefined

  return (
    <div
      className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
        loaded ? 'border-[var(--deck)]/50 bg-veil/[0.06]' : 'border-veil/10 hover:border-veil/20'
      }`}
      style={{ '--deck': color } as React.CSSProperties}
    >
      <button
        type="button"
        onClick={() => switchTo(pair, v.songId)}
        aria-label={`${playing ? '暂停' : '播放'} ${side} 版：${v.year} ${v.albumZh}`}
        className={`grid size-9 shrink-0 place-items-center rounded-full transition max-md:size-11 ${
          loaded ? 'bg-[var(--deck)] text-on-accent' : 'border border-veil/20 text-foam/80 hover:border-[var(--deck)] hover:text-[var(--deck)]'
        }`}
      >
        {playing ? <Pause className="size-3.5 fill-current" /> : <Play className="size-3.5 translate-x-px fill-current" />}
      </button>
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2 text-[12px]">
          <span className="font-mono font-semibold text-[var(--deck)]">{side}</span>
          <span className="font-mono text-foam/85">{v.year}</span>
          <span lang="ja" className="min-w-0 truncate font-serif text-foam/75">
            {v.albumZh}
          </span>
        </p>
        <p className="mt-0.5 truncate text-[11px] text-mist">
          {v.tagZh}
          {loaded && time > 0 && <span className="font-mono"> · {formatTime(time)}</span>}
        </p>
      </div>
      <button
        type="button"
        onClick={() => jumpToSong(v.songId)}
        title={arc ? `前往 Part ${arc.partNumber} · ${arc.titleZh}` : '前往展厅'}
        aria-label={`前往展厅：${v.year} ${v.albumZh}`}
        className="grid size-8 shrink-0 place-items-center rounded-lg text-mist transition hover:bg-veil/10 hover:text-foam max-md:size-10"
      >
        <ArrowUpRight className="size-3.5" />
      </button>
    </div>
  )
}

export function RerecordingStrip({ songId }: { songId: string }) {
  const match = findRerecording(songId)
  const isLoaded = usePlayerStore((s) => s.loadedSongId === songId)
  const time = usePlayerStore((s) => s.time)
  const playSongAt = usePlayerStore((s) => s.playSongAt)
  if (!match) return null
  const { counterpart, side } = match
  const other = side === 'A' ? 'B' : 'A'

  const swap = () => {
    void playSongAt(counterpart.songId, isLoaded && time > 1 ? time : null)
    useArchiveStore.setState({ activeSongId: counterpart.songId })
  }

  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-veil/10 bg-veil/[0.04] px-3 py-2 max-md:flex-wrap">
      <p className="min-w-0 flex-1 text-[11.5px] leading-snug text-mist">
        <span className="text-foam/80">时空重录对照</span> · {counterpart.year}
        <span lang="ja">{counterpart.albumZh}</span>版
      </p>
      <button
        type="button"
        onClick={swap}
        title={isLoaded && time > 1 ? `从 ${formatTime(time)} 切到 ${other} 版` : `从头播放 ${other} 版`}
        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-elma/40 px-2.5 py-1 text-[11px] text-elma transition hover:bg-elma/10 max-md:h-9 max-md:px-3"
      >
        同步进度切听 {other} 版
        <ArrowLeftRight className="size-3.5" />
      </button>
    </div>
  )
}
