// 宇宙伏笔传送门：Part 1 的胶片切片指向 Part 2~5 的某首曲目，点击平滑跳转到目标展厅并聚焦 / 播放。
import { ArrowUpRight, Orbit } from 'lucide-react'
import { allSongById } from '../../data'
import { arcById } from '../../config/arcs'
import { useTheme } from '../../theme'
import { jumpToArcSong } from '../nininshou/meta'

interface Props {
  targetSongId: string
  noteZh?: string
  /** 紧凑芯片（考据卡内）/ 完整卡片（切片档案内） */
  compact?: boolean
}

export function FutureEchoPortal({ targetSongId, noteZh, compact = false }: Props) {
  const theme = useTheme()
  const song = allSongById.get(targetSongId)
  const arc = song ? arcById.get(song.arc) : undefined
  if (!song || !arc) return null
  const accent = theme === 'light' ? arc.accentColorLight : arc.accentColorDark
  const label = `宇宙伏笔传送门 · Part ${arc.partNumber} ${arc.titleZh}`

  if (compact)
    return (
      <button
        onClick={() => jumpToArcSong(song.id)}
        title={`跳转到 Part ${arc.partNumber}《${song.titleJa}》`}
        className="group inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] transition hover:-translate-y-px"
        style={{
          borderColor: `color-mix(in oklab, ${accent} 50%, transparent)`,
          background: `color-mix(in oklab, ${accent} 10%, transparent)`,
          boxShadow: `0 0 14px -6px ${accent}`,
        }}
      >
        <Orbit className="size-3.5" style={{ color: accent }} />
        <span className="font-mono text-[10px] tracking-wider" style={{ color: accent }}>
          P{arc.partNumber}
        </span>
        <span lang="ja" className="font-serif text-foam">
          {song.titleJa}
        </span>
        <ArrowUpRight className="size-3.5 text-mist transition group-hover:text-foam" />
      </button>
    )

  return (
    <button
      onClick={() => jumpToArcSong(song.id)}
      className="portal-ring group relative isolate flex w-full items-start gap-3 overflow-hidden rounded-xl border p-3 text-left transition hover:-translate-y-px"
      style={
        {
          '--portal': `color-mix(in oklab, ${accent} 35%, transparent)`,
          borderColor: `color-mix(in oklab, ${accent} 50%, transparent)`,
          boxShadow: `0 0 28px -12px ${accent}`,
        } as React.CSSProperties
      }
    >
      {/* 流光底 + 内衬：流光只在边缘露出一圈 */}
      <span aria-hidden className="absolute inset-[1.5px] -z-0 rounded-[10px] bg-deep/95" />
      <span
        aria-hidden
        className="absolute inset-[1.5px] rounded-[10px]"
        style={{ background: `linear-gradient(120deg, color-mix(in oklab, ${accent} 14%, transparent), transparent 70%)` }}
      />
      <span className="relative grid size-9 shrink-0 place-items-center rounded-full" style={{ background: `color-mix(in oklab, ${accent} 18%, transparent)`, color: accent }}>
        <Orbit className="size-4 transition-transform duration-700 group-hover:rotate-180" />
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="block text-[11px] tracking-wider" style={{ color: accent }}>
          {label}
        </span>
        <span className="mt-0.5 block font-serif text-[15px] text-foam">
          <span lang="ja">{song.titleJa}</span>
          <span className="ml-1.5 text-xs text-mist">{song.titleZh}</span>
        </span>
        {noteZh && <span className="mt-1 block text-xs leading-relaxed text-foam/70">{noteZh}</span>}
      </span>
      <ArrowUpRight className="relative size-4 shrink-0 text-mist transition group-hover:text-foam" />
    </button>
  )
}
