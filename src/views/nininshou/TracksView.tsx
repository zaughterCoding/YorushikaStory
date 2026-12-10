// Part 5 子视图「全曲目目录」：按四幕陈列 22 曲档案——曲序、视角、纯音乐标记、剧情摘要与一键播放。
import { Mail, Pause, Play } from 'lucide-react'
import { PERSPECTIVE_META } from '../../components/nininshou/meta'
import { NININ_ACTS, NININ_ACT_LABEL, nininLetterById, nininSongsByAct } from '../../data'
import { playNininSong, useNininActiveSongId, useNininPlaying, useNininStore } from '../../store/useNininStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import type { NininSong } from '../../types'

export function TracksView() {
  return (
    <div className="mx-auto max-w-5xl">
      <header>
        <p className="text-[11px] tracking-[0.25em] text-[var(--redpen)]">TRACK ARCHIVE · 22</p>
        <h1 className="mt-1 font-serif text-2xl font-semibold text-foam max-md:text-xl">全曲目目录</h1>
        <p className="mt-1 text-sm text-mist">
          『二人称』全 22 曲，按书简物语的四幕排列。视角：
          {(['boy', 'sensei', 'dialogue'] as const).map((p) => (
            <span key={p} className="ml-2 inline-flex items-center gap-1">
              <span className="size-2 rounded-full" style={{ background: PERSPECTIVE_META[p].color }} />
              {PERSPECTIVE_META[p].zh}
            </span>
          ))}
        </p>
      </header>

      <div className="mt-6 space-y-8">
        {NININ_ACTS.map((act) => (
          <section key={act} aria-labelledby={`tracks-${act}`}>
            <h2 id={`tracks-${act}`} className="mb-3 flex items-baseline gap-3 border-b border-veil/10 pb-2 font-serif">
              <span className="text-sm tracking-[0.2em] text-[var(--redpen)]">第{NININ_ACT_LABEL[act].no}幕</span>
              <span className="text-lg text-foam">{NININ_ACT_LABEL[act].zh}</span>
              <span className="ml-auto text-xs text-mist">{nininSongsByAct(act).length} 曲</span>
            </h2>
            <ol className="space-y-2">
              {nininSongsByAct(act).map((s) => (
                <TrackRow key={s.id} song={s} />
              ))}
            </ol>
          </section>
        ))}
      </div>
    </div>
  )
}

function TrackRow({ song }: { song: NininSong }) {
  const activeId = useNininActiveSongId()
  const playing = useNininPlaying(song.id)
  const toggle = usePlayerStore((s) => s.toggle)
  const showLetter = useNininStore((s) => s.showLetter)
  const p = PERSPECTIVE_META[song.perspective]
  const active = activeId === song.id
  const letter = nininLetterById.get(song.correspondenceIds[0] ?? '')
  return (
    <li
      className="glass-panel grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-4 p-4 transition max-sm:gap-x-2.5 max-sm:p-3.5"
      style={active ? { boxShadow: '0 0 0 1px color-mix(in oklab, var(--redpen) 55%, transparent), 0 10px 30px -18px var(--redpen)' } : undefined}
    >
      <span className="w-9 pt-0.5 text-right font-serif text-2xl leading-none tabular-nums text-foam/35 max-sm:w-7 max-sm:text-xl">
        {String(song.trackNumber).padStart(2, '0')}
      </span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <h3 lang="ja" className="font-serif text-lg text-foam">
            {song.titleJa}
          </h3>
          <span className="text-sm text-mist">{song.titleZh}</span>
          <span
            className="rounded-full border px-2 py-px text-[11px]"
            style={{ borderColor: `color-mix(in oklab, ${p.color} 50%, transparent)`, color: p.color }}
          >
            {p.zh}
          </span>
          {song.isInstrumental && <span className="rounded-full bg-veil/[0.06] px-2 py-px text-[11px] text-mist">纯音乐</span>}
        </div>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-foam/75">{song.storySummaryZh}</p>
        {letter && (
          <button
            onClick={() => showLetter(letter.id)}
            className="mt-2 inline-flex items-center gap-1 text-xs text-[var(--inkgreen)] underline-offset-2 hover:underline"
          >
            <Mail className="size-3.5" /> 拆开{letter.envelopeLabel}
          </button>
        )}
      </div>
      <button
        onClick={() => (playing ? void toggle() : playNininSong(song.id))}
        aria-label={playing ? `暂停 ${song.titleJa}` : `播放 ${song.titleJa}`}
        className="grid size-10 shrink-0 place-items-center rounded-full text-white shadow-sm transition hover:brightness-110 max-sm:size-9"
        style={{ background: p.color }}
      >
        {playing ? <Pause className="size-4" /> : <Play className="size-4 translate-x-px" fill="currentColor" />}
      </button>
    </li>
  )
}
