// 「曲目陈列」双面曲目图鉴：Side A · 盗作（14 曲）/ Side B · 創作（5 曲）。
import { Pause, Play } from 'lucide-react'
import { plagChapterById, plagSongsBySide } from '../../data'
import { SIDE_COLOR } from '../../components/map/geo'
import { PERSPECTIVE_LABEL, SIDE_META } from '../../components/plagiarism/meta'
import { playPlagSong, usePlagActiveSongId, usePlagiarismStore } from '../../store/usePlagiarismStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import type { PlagiarismSong, TapeSide } from '../../types'

export function TracksView() {
  return (
    <div className="mx-auto max-w-[1500px] space-y-10">
      {(['A', 'B'] as const).map((side) => (
        <SideShelf key={side} side={side} />
      ))}
    </div>
  )
}

function SideShelf({ side }: { side: TapeSide }) {
  const songs = plagSongsBySide(side)
  const c = SIDE_COLOR[side]
  const m = SIDE_META[side]
  return (
    <section aria-label={`Side ${side} · ${m.ja}`}>
      <header className="mb-4 flex flex-wrap items-center gap-3 border-b pb-3" style={{ borderColor: `color-mix(in oklab, ${c} 35%, transparent)` }}>
        <span className="grid size-10 place-items-center rounded-full font-display text-xl font-bold text-on-accent" style={{ background: c }}>
          {side}
        </span>
        <div>
          <h2 className="font-serif text-xl font-semibold tracking-wide" style={{ color: c }}>
            Side {side} · <span lang="ja">{m.ja}</span>（{songs.length} 曲）
          </h2>
          <p className="text-xs text-mist">
            ヨルシカ『{m.ja}』· {m.year} · {side === 'A' ? 'Album' : 'EP'}
          </p>
        </div>
      </header>
      <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {songs.map((s) => (
          <TrackCard key={s.id} song={s} />
        ))}
      </ol>
    </section>
  )
}

function TrackCard({ song: s }: { song: PlagiarismSong }) {
  const activeId = usePlagActiveSongId()
  const focusSong = usePlagiarismStore((st) => st.focusSong)
  const selectChapter = usePlagiarismStore((st) => st.selectChapter)
  const setView = usePlagiarismStore((st) => st.setView)
  const playing = usePlayerStore((st) => st.playing && st.loadedSongId === s.id)
  const c = SIDE_COLOR[s.side]
  const on = s.id === activeId
  return (
    <li
      className="glass-panel flex flex-col !rounded-xl p-4 transition"
      style={on ? { boxShadow: `0 0 0 1.5px color-mix(in oklab, ${c} 70%, transparent), 0 10px 30px -16px ${c}` } : undefined}
    >
      <div className="flex items-start gap-3">
        <span className="font-mono text-2xl leading-none tabular-nums" style={{ color: c }}>
          {String(s.trackNumber).padStart(2, '0')}
        </span>
        <button onClick={() => focusSong(s.id)} className="min-w-0 flex-1 text-left">
          <span lang="ja" className="block truncate font-serif text-base font-semibold text-foam">
            {s.titleJa}
          </span>
          <span className="block truncate text-xs text-mist">{s.titleZh}</span>
        </button>
        <button
          onClick={() => (playing ? usePlayerStore.getState().toggle() : playPlagSong(s.id))}
          className="grid size-9 shrink-0 place-items-center rounded-full text-on-accent transition hover:scale-105"
          style={{ background: c }}
          aria-label={playing ? `暂停「${s.titleJa}」` : `播放「${s.titleJa}」`}
        >
          {playing ? <Pause className="size-4 fill-current" /> : <Play className="size-4 translate-x-px fill-current" />}
        </button>
      </div>
      <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] tracking-wider">
        <span className="rounded-sm border px-1.5 py-px" style={{ borderColor: `color-mix(in oklab, ${c} 45%, transparent)`, color: c }}>
          视角 · {PERSPECTIVE_LABEL[s.perspective]}
        </span>
        {s.isInstrumental && <span className="rounded-sm border border-veil/15 px-1.5 py-px text-mist">纯音乐 Inst.</span>}
      </div>
      <p className="mt-2 flex-1 text-[13px] leading-relaxed text-foam/75">{s.storySummaryZh}</p>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {s.chapterIds.map((id) => {
          const ch = plagChapterById.get(id)!
          return (
            <button
              key={id}
              onClick={() => {
                selectChapter(id)
                focusSong(s.id)
                setView('tape')
              }}
              className="rounded-full border border-veil/10 px-2 py-0.5 text-[11px] text-mist transition hover:border-veil/30 hover:text-foam"
            >
              📖 {ch.eraLabel}
            </button>
          )
        })}
      </div>
    </li>
  )
}
