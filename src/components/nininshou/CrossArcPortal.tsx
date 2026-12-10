// 跨篇章回响传送门：书简的 crossArcRef 指向 Part 2~4 的某首曲目，点击跳转该展厅并聚焦 / 播放。
import { ArrowUpRight, Sparkles } from 'lucide-react'
import { allSongById } from '../../data'
import { arcById } from '../../config/arcs'
import { useTheme } from '../../theme'
import type { CrossArcRef } from '../../types'
import { jumpToArcSong } from './meta'

export function CrossArcPortal({ crossRef }: { crossRef: CrossArcRef }) {
  const theme = useTheme()
  const song = allSongById.get(crossRef.targetSongId)
  const arc = arcById.get(crossRef.targetArc)
  if (!song || !arc) return null
  const accent = theme === 'light' ? arc.accentColorLight : arc.accentColorDark
  return (
    <button
      onClick={() => jumpToArcSong(song.id)}
      className="group relative flex w-full items-start gap-3 overflow-hidden rounded-xl border p-3 text-left transition hover:-translate-y-px"
      style={{
        borderColor: `color-mix(in oklab, ${accent} 45%, transparent)`,
        background: `linear-gradient(120deg, color-mix(in oklab, ${accent} 12%, transparent), transparent 70%)`,
        boxShadow: `0 0 24px -12px ${accent}`,
      }}
    >
      {/* 微光扫过 */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 opacity-0 transition-all duration-700 group-hover:left-full group-hover:opacity-100"
        style={{ background: `linear-gradient(90deg, transparent, color-mix(in oklab, ${accent} 22%, transparent), transparent)` }}
      />
      <span className="grid size-9 shrink-0 place-items-center rounded-full" style={{ background: `color-mix(in oklab, ${accent} 18%, transparent)`, color: accent }}>
        <Sparkles className="size-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-2 text-[11px] tracking-wider" style={{ color: accent }}>
          跨篇章回响传送门 · Part {arc.partNumber} {arc.titleZh}
        </span>
        <span className="mt-0.5 block font-serif text-[15px] text-foam">
          <span lang="ja">{song.titleJa}</span>
          <span className="ml-1.5 text-xs text-mist">{song.titleZh}</span>
        </span>
        <span className="mt-1 block text-xs leading-relaxed text-foam/70">{crossRef.noteZh}</span>
      </span>
      <ArrowUpRight className="size-4 shrink-0 text-mist transition group-hover:text-foam" />
    </button>
  )
}
