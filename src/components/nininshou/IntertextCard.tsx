// Part 5 考据卡片：文学引用 / 曲目互文 / 跨篇章回响。专内曲目点击聚焦，其他篇章曲目点击跳转展厅。
import { ArrowUpRight, BookOpen, Link2 } from 'lucide-react'
import { arcById } from '../../config/arcs'
import { allSongById, nininSongById } from '../../data'
import { useNininStore } from '../../store/useNininStore'
import { alpha } from '../../theme'
import type { Intertextuality } from '../../types'
import { INTERTEXT_TYPE_LABEL, jumpToArcSong } from './meta'

export function IntertextCard({ inter, dense = false }: { inter: Intertextuality; dense?: boolean }) {
  const focusSong = useNininStore((s) => s.focusSong)
  const cross = inter.arc === 'cross-arc'
  const lit = inter.literature
  return (
    <article className={`glass-panel ${dense ? 'p-4' : 'p-5'}`}>
      <p className="flex flex-wrap items-center gap-2 text-[10px] tracking-wider text-mist">
        <span className="rounded bg-veil/[0.06] px-1.5 py-px">{INTERTEXT_TYPE_LABEL[inter.type]}</span>
        {cross && (
          <span className="inline-flex items-center gap-1 rounded-full px-1.5 py-px text-accent" style={{ background: alpha('var(--color-accent)', 0.12) }}>
            <Link2 className="size-3" /> 跨篇章回响
          </span>
        )}
      </p>
      <h4 className="mt-1.5 font-serif text-[15px] leading-snug text-foam">{inter.titleZh}</h4>

      <ul className="mt-2.5 flex flex-wrap gap-1.5">
        {inter.references.map((r) => {
          const s = allSongById.get(r.songId)
          if (!s) return null
          const own = nininSongById.has(r.songId)
          const arc = arcById.get(s.arc)
          return (
            <li key={r.songId}>
              <button
                onClick={() => (own ? focusSong(r.songId) : jumpToArcSong(r.songId))}
                title={own ? '在本展厅聚焦' : `前往 Part ${arc?.partNumber} ${arc?.titleZh}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-veil/15 px-2.5 py-0.5 text-xs transition hover:border-accent/60 hover:bg-veil/[0.03]"
              >
                {!own && <span className="text-[10px] text-accent">P{arc?.partNumber}</span>}
                <span lang="ja" className="font-serif text-foam">
                  {s.titleJa}
                </span>
                {!own && <ArrowUpRight className="size-3 text-mist" />}
              </button>
              {(r.lyricJa || (r.lyricZh && !s.isInstrumental)) && (
                <p className="mt-1 pl-2 text-[11px] text-mist">
                  {r.lyricJa && <span lang="ja">{r.lyricJa} </span>}
                  {r.lyricZh}
                </p>
              )}
            </li>
          )
        })}
      </ul>

      {lit && (
        <div className="mt-3 rounded-md border-l-2 border-[var(--inkgreen)]/60 bg-veil/[0.025] px-3 py-2">
          <p className="flex items-center gap-1.5 text-xs text-[var(--inkgreen)]">
            <BookOpen className="size-3.5" />
            {lit.author} {lit.workTitle}
          </p>
          {lit.originalQuote && <p className="mt-1.5 font-serif text-[13.5px] leading-relaxed text-foam/90">「{lit.originalQuote}」</p>}
          <p className="mt-1.5 text-xs leading-relaxed text-foam/70">{lit.connectionZh}</p>
        </div>
      )}

      <p className={`mt-3 leading-relaxed text-foam/80 ${dense ? 'text-[13px]' : 'text-sm'}`}>{inter.analysisZh}</p>
    </article>
  )
}
