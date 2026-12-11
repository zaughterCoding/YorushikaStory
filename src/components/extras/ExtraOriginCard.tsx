// Part 6 考据卡（intertextuality.json）：拾遗馆单曲以迷你封套芯片呈现、点击放上唱机；
// Part 1~5 曲目渲染为跨展厅传送门芯片，点击跳转到目标展厅并聚焦该曲。
import { BookOpen, Clapperboard, Orbit, Repeat2, Users } from 'lucide-react'
import { allSongById, extraMotifById, extraSongById } from '../../data'
import { useExtrasStore } from '../../store/useExtrasStore'
import type { Intertextuality, IntertextType } from '../../types'
import { FutureEchoPortal } from '../natsukusa/FutureEchoPortal'
import { ReferencePlay } from '../player/ReferencePlay'
import { SleeveCover } from './SleeveCover'

export const EXTRA_INTERTEXT_LABEL: Partial<Record<IntertextType, string>> = {
  literature: '文学原型',
  tie_in: '影视动画联动',
  tribute: '致敬翻唱',
  cross_arc: '跨篇章谱系',
  song_echo: '曲目互文',
  both: '曲目 × 文学',
}
const ICON = { literature: BookOpen, tie_in: Clapperboard, tribute: Users, cross_arc: Orbit } as const

interface Props {
  inter: Intertextuality
  activeSongId?: string
  /** 紧凑模式（试听区下方）：收起文学出处释义与意象标签 */
  compact?: boolean
}

export function ExtraOriginCard({ inter, activeSongId, compact = false }: Props) {
  const showOnTurntable = useExtrasStore((s) => s.showOnTurntable)
  const Icon = ICON[inter.type as keyof typeof ICON] ?? Repeat2
  const cross = inter.arc === 'cross-arc'
  const own = inter.references.filter((r) => extraSongById.has(r.songId))
  const others = inter.references.filter((r) => !extraSongById.has(r.songId) && allSongById.has(r.songId))
  const lyric = inter.references.find((r) => r.lyricJa)
  const lit = inter.literature

  return (
    <article data-anchor={compact ? undefined : `inter-${inter.id}`} className={`rounded-xl border border-veil/10 bg-deep/60 ${compact ? 'p-3.5' : 'p-4 lg:p-5'}`}>
      <p className={`flex items-center gap-1.5 text-[11px] tracking-wider ${cross ? 'text-elma' : 'text-amy'}`}>
        <Icon className="size-3.5" />
        {EXTRA_INTERTEXT_LABEL[inter.type] ?? inter.type}
      </p>
      <h4 className={`mt-1 font-serif font-semibold leading-snug text-foam ${compact ? 'text-[14.5px]' : 'text-base'}`}>{inter.titleZh}</h4>

      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
        {own.map((r) => {
          const s = extraSongById.get(r.songId)!
          const on = r.songId === activeSongId
          return (
            <span key={r.songId} className="inline-flex items-center gap-1">
              <button
                onClick={() => showOnTurntable(r.songId)}
                className={`flex items-center gap-1.5 rounded-full border py-0.5 pl-0.5 pr-2 text-[11.5px] transition ${on ? 'border-veil/30 bg-veil/[0.06]' : 'border-veil/10 hover:bg-veil/5'}`}
              >
                <span className="size-4 overflow-hidden rounded-[2px]">
                  <SleeveCover song={s} mini />
                </span>
                <span lang="ja" className="font-serif text-foam">
                  {s.titleJa}
                </span>
              </button>
              <ReferencePlay songId={r.songId} timestampSec={r.timestampSec} color={s.sleevePalette[1]} />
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
            const m = extraMotifById.get(id)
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
