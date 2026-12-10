// 美术馆展签：曲序、日 / 中文曲名、版本徽章，以及「光影色域重构」的合规小字。
import type { GentouSong } from '../../types'

export function ReleaseBadge({ song, className = '' }: { song: GentouSong; className?: string }) {
  const digital = song.releaseType === 'digital'
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full border px-2 py-px text-[10px] tracking-wider ${
        digital ? 'border-accent/45 text-accent' : 'border-veil/20 text-mist'
      } ${className}`}
      title={digital ? '另有数字发行' : '仅收录于画集《幻燈》'}
    >
      {digital ? '数字版' : '画集限定'}
    </span>
  )
}

export function InstrumentalMark({ className = '' }: { className?: string }) {
  return <span className={`shrink-0 rounded bg-veil/[0.06] px-1.5 py-px text-[10px] text-mist ${className}`}>纯音乐</span>
}

export const pad2 = (n: number) => String(n).padStart(2, '0')

export const PLATE_NOTE = '以光影色域重构曲目意象 · 致敬实体画集'

/** 大尺寸画框下方的展签 */
export function PlateLabel({ song, note = true }: { song: GentouSong; note?: boolean }) {
  return (
    <figcaption className="mt-4 border-l-2 border-accent/60 pl-3">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-mono text-[11px] tracking-[0.2em] text-mist">No.{pad2(song.trackNumber)}</span>
        <ReleaseBadge song={song} />
        {song.isInstrumental && <InstrumentalMark />}
      </div>
      <p className="mt-1 font-serif text-xl leading-snug text-foam">
        <span lang="ja">{song.titleJa}</span>
        <span className="ml-2 text-sm text-mist">{song.titleZh}</span>
      </p>
      {note && <p className="mt-1 text-[10px] tracking-wider text-mist/80">{PLATE_NOTE}</p>}
    </figcaption>
  )
}
