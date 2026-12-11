// Part 1 子视图「双专胶卷」：按 Roll 01《夏草が邪魔をする》/ Roll 02《負け犬にアンコールはいらない》分组陈列全 16 曲。
// 每行一条迷你胶片色条 + 帧号 + 曲序 + 日中曲名 + 纯音乐标记 + 一键播放 / 去放映厅。
import { Film, Pause, Play } from 'lucide-react'
import { NATSU_ROLL_LABEL, NATSU_ROLLS, natsuSceneBySong, natsuSongsByRoll } from '../../data'
import { FilmImage } from '../../components/natsukusa/FilmImage'
import { FILM_GRAIN, ROLL_COLOR } from '../../components/natsukusa/meta'
import { playNatsuSong, useNatsuActiveSongId, useNatsuPlaying, useNatsuStore } from '../../store/useNatsuStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import type { NatsuRoll, NatsuSong } from '../../types'

export function RollsView() {
  return (
    <div className="mx-auto max-w-[1400px]">
      <header>
        <p className="font-mono text-[11px] tracking-[0.3em] text-accent">ROLL CATALOGUE</p>
        <h1 className="mt-1 font-serif text-2xl font-semibold text-foam max-md:text-xl">
          双专胶卷 <span lang="ja" className="ml-1 text-base font-normal text-mist">二本のロール</span>
        </h1>
        <p className="mt-1 text-sm text-mist">两张迷你专辑剪成的两卷夏日胶片，共 16 帧。点击曲名回到放映厅查看这一帧。</p>
      </header>
      <div className="mt-5 grid gap-5 xl:grid-cols-2">
        {NATSU_ROLLS.map((r) => (
          <RollCan key={r} roll={r} />
        ))}
      </div>
    </div>
  )
}

/** 一卷胶片：片盒标签 + 接触印相条 + 曲目表 */
function RollCan({ roll }: { roll: NatsuRoll }) {
  const label = NATSU_ROLL_LABEL[roll]
  const songs = natsuSongsByRoll(roll)
  const color = ROLL_COLOR[roll]
  return (
    <section aria-label={`Roll 0${label.no} ${label.ja}`} className="glass-panel overflow-hidden p-0">
      <header className="relative flex items-end gap-4 border-b border-veil/10 px-4 py-4 lg:px-5">
        <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: color }} />
        <div className="min-w-0">
          <p className="font-mono text-[10.5px] tracking-[0.3em]" style={{ color }}>
            ROLL 0{label.no} · {label.year} · MINI ALBUM
          </p>
          <h2 lang="ja" className="mt-1 font-serif text-lg font-semibold leading-snug text-foam lg:text-xl">
            {label.ja}
          </h2>
          <p className="text-[13px] text-mist">
            {label.zh} · {songs.length} 曲
          </p>
        </div>
      </header>
      {/* 接触印相：整卷色调一览 */}
      <div aria-hidden className="flex gap-[3px] bg-[var(--film-base)] px-4 py-2 lg:px-5">
        {songs.map((s) => (
          <span key={s.id} className="relative aspect-[3/2] min-w-0 flex-1 overflow-hidden rounded-[2px]">
            <FilmImage song={s} size="sm" decorative imgClassName="brightness-90 saturate-90" />
            <span className="absolute inset-0 opacity-30 mix-blend-overlay" style={{ backgroundImage: FILM_GRAIN }} />
          </span>
        ))}
      </div>
      <ol>
        {songs.map((s) => (
          <TrackRow key={s.id} song={s} />
        ))}
      </ol>
    </section>
  )
}

function TrackRow({ song }: { song: NatsuSong }) {
  const activeId = useNatsuActiveSongId()
  const playing = useNatsuPlaying(song.id)
  const toggle = usePlayerStore((s) => s.toggle)
  const showInProjector = useNatsuStore((s) => s.showInProjector)
  const scene = natsuSceneBySong(song.id)
  const active = activeId === song.id
  const color = ROLL_COLOR[song.roll]
  return (
    <li className={`group flex items-center gap-3 border-b border-veil/[0.06] px-4 py-2.5 last:border-b-0 lg:px-5 ${active ? 'bg-veil/[0.05]' : 'hover:bg-veil/[0.03]'}`}>
      <span className="w-7 shrink-0 text-right font-mono text-[11px] tabular-nums text-mist">{String(song.trackNumber).padStart(2, '0')}</span>
      {/* 迷你胶片色条 */}
      {/* 3:2 迷你胶片缩略（缺图时回退 filmTone 渐变） */}
      <span className="relative aspect-[3/2] w-[72px] shrink-0 overflow-hidden rounded-[3px] ring-1 ring-black/5 max-sm:w-[60px]" style={{ boxShadow: active ? `0 0 0 2px ${color}` : undefined }}>
        <FilmImage song={song} size="sm" decorative />
        <span className="absolute inset-0 opacity-25 mix-blend-overlay" style={{ backgroundImage: FILM_GRAIN }} />
        <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/55 to-transparent" />
        <span className="absolute bottom-0.5 left-1 font-mono text-[8.5px] text-white/95 [text-shadow:0_1px_2px_rgb(0_0_0/0.7)]">{song.frameCode}</span>
      </span>
      <button onClick={() => showInProjector(song.id)} className="min-w-0 flex-1 text-left" title="在胶片放映中查看这一帧">
        <span className="flex items-baseline gap-2">
          <span lang="ja" className="truncate font-serif text-[15px] text-foam group-hover:underline group-hover:decoration-veil/30 group-hover:underline-offset-4">
            {song.titleJa}
          </span>
          {song.isInstrumental && <span className="shrink-0 rounded-sm border border-veil/15 px-1 font-mono text-[9px] tracking-wider text-mist">INST.</span>}
        </span>
        <span className="block truncate text-[12px] text-mist">
          {song.titleZh}
          {scene && <span className="max-sm:hidden"> · {scene.timeStampLabel}</span>}
        </span>
      </button>
      <button
        onClick={() => showInProjector(song.id)}
        aria-label={`在胶片放映中查看《${song.titleJa}》`}
        className="grid size-8 shrink-0 place-items-center rounded-full text-mist transition hover:bg-veil/5 hover:text-foam max-sm:hidden"
      >
        <Film className="size-4" />
      </button>
      <button
        onClick={() => (playing ? void toggle() : playNatsuSong(song.id))}
        aria-label={playing ? `暂停《${song.titleJa}》` : `播放《${song.titleJa}》`}
        className="grid size-8 shrink-0 place-items-center rounded-full border transition hover:brightness-110"
        style={{ borderColor: `color-mix(in oklab, ${color} 55%, transparent)`, color, background: playing ? `color-mix(in oklab, ${color} 15%, transparent)` : undefined }}
      >
        {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
      </button>
    </li>
  )
}
