// 关联考据卡（intertextuality.json）：Part 1 本卷曲目可点击聚焦；Part 2~5 曲目渲染为宇宙伏笔传送门芯片。
import { BookOpen, Orbit, Repeat2 } from 'lucide-react'
import { allSongById, natsuMotifById, natsuSongById } from '../../data'
import { useNatsuStore } from '../../store/useNatsuStore'
import type { Intertextuality } from '../../types'
import { ReferencePlay } from '../player/ReferencePlay'
import { FutureEchoPortal } from './FutureEchoPortal'
import { FilmImage } from './FilmImage'
import { intertextLabel, isCrossArc, ROLL_COLOR } from './meta'

interface Props {
  inter: Intertextuality
  /** 当前帧：在引用列表中高亮 */
  activeSongId?: string
  /** 紧凑模式（放映厅右栏）：收起意象标签 */
  compact?: boolean
}

export function OriginCard({ inter, activeSongId, compact = false }: Props) {
  const showInProjector = useNatsuStore((s) => s.showInProjector)
  const cross = isCrossArc(inter)
  const lit = inter.literature
  const Icon = cross ? Orbit : lit ? BookOpen : Repeat2
  const own = inter.references.filter((r) => natsuSongById.has(r.songId))
  const others = inter.references.filter((r) => !natsuSongById.has(r.songId) && allSongById.has(r.songId))
  const lyric = inter.references.find((r) => r.lyricJa)

  return (
    <article data-anchor={compact ? undefined : `inter-${inter.id}`} className={`rounded-xl border border-veil/10 bg-deep/60 ${compact ? 'p-3.5' : 'p-4 lg:p-5'}`}>
      <p className={`flex items-center gap-1.5 text-[11px] tracking-wider ${cross ? 'text-elma' : 'text-amy'}`}>
        <Icon className="size-3.5" />
        {intertextLabel(inter)}
      </p>
      <h4 className={`mt-1 font-serif font-semibold leading-snug text-foam ${compact ? 'text-[14.5px]' : 'text-base'}`}>{inter.titleZh}</h4>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {own.map((r) => {
          const s = natsuSongById.get(r.songId)!
          const on = r.songId === activeSongId
          return (
            <span key={r.songId} className="inline-flex items-center gap-1">
              <button
                onClick={() => showInProjector(r.songId)}
                className={`flex items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2 text-[11.5px] transition ${on ? 'bg-veil/[0.06]' : 'hover:bg-veil/5'}`}
                style={{ borderColor: `color-mix(in oklab, ${ROLL_COLOR[s.roll]} ${on ? 75 : 35}%, transparent)` }}
              >
                <span className="relative size-4 overflow-hidden rounded-full">
                  <FilmImage song={s} size="sm" decorative />
                </span>
                <span className="font-mono text-[9.5px] text-mist">{s.frameCode}</span>
                <span lang="ja" className="font-serif text-foam">
                  {s.titleJa}
                </span>
              </button>
              <ReferencePlay songId={r.songId} timestampSec={r.timestampSec} color={ROLL_COLOR[s.roll]} />
            </span>
          )
        })}
        {others.map((r) => (
          <span key={r.songId} className="inline-flex items-center gap-1">
            <FutureEchoPortal targetSongId={r.songId} compact />
            <ReferencePlay songId={r.songId} timestampSec={r.timestampSec} />
          </span>
        ))}
      </div>

      {lyric && (
        <p className="mt-2.5 font-serif text-[13px] leading-relaxed text-foam/85">
          <span lang="ja">「{lyric.lyricJa}」</span>
          {lyric.lyricZh && <span className="ml-1 text-mist">{lyric.lyricZh}</span>}
        </p>
      )}

      {lit && (
        <div className="mt-2.5 rounded-lg bg-veil/[0.035] px-3 py-2">
          <p className="text-[11.5px] text-mist">
            {lit.author} · {lit.workTitle}
          </p>
          {lit.originalQuote && <p className="mt-1 font-serif text-[13px] leading-relaxed text-foam/85">「{lit.originalQuote}」</p>}
          {!compact && <p className="mt-1 text-[12.5px] leading-relaxed text-foam/70">{lit.connectionZh}</p>}
        </div>
      )}

      <p className={`mt-2.5 leading-[1.9] text-foam/75 ${compact ? 'text-[12.5px]' : 'text-[13.5px]'}`}>{inter.analysisZh}</p>

      {!compact && (
        <div className="mt-3 flex flex-wrap gap-1">
          {inter.motifIds.map((id) => {
            const m = natsuMotifById.get(id)
            return (
              m && (
                <span key={id} className="rounded bg-veil/5 px-1.5 py-px text-[10.5px] text-mist">
                  <span lang="ja">{m.labelJa}</span> · {m.labelZh}
                </span>
              )
            )
          })}
        </div>
      )}
    </article>
  )
}
