// 盗作与互文证物卡：古典乐致敬（乐谱 / 黑胶内页注释样式）、文学原型（书页引文）、歌词切片对照。
// 「磁带与档案」下半部与「盗作与溯源」画廊共用。
import { BookOpen, Clock } from 'lucide-react'
import { allSongById, isPlagiarismSong, plagMotifById } from '../../data'
import { usePlagiarismStore } from '../../store/usePlagiarismStore'
import type { ClassicalSource, Intertextuality, IntertextType, LiteratureSource } from '../../types'
import { UnverifiedTag } from '../letters/IntertextEcho'
import { songColor } from '../map/geo'

export const EVIDENCE_TYPE_LABEL: Record<IntertextType, string> = {
  classical_homage: '古典乐致敬',
  literature: '文学原型',
  both: '曲目 × 文学',
  song_echo: '曲目互文',
  tie_in: '影视联动',
  tribute: '致敬翻唱',
  cross_arc: '跨篇章谱系',
}

const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`

export function EvidenceCard({ inter, activeSongId, compact = false }: { inter: Intertextuality; activeSongId?: string | null; compact?: boolean }) {
  const focusSong = usePlagiarismStore((s) => s.focusSong)
  const selectMotif = usePlagiarismStore((s) => s.selectMotif)
  const cross = inter.arc === 'cross-arc'
  return (
    <article className="glass-panel overflow-hidden !rounded-xl p-4">
      <header className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-sm bg-veil/[0.06] px-1.5 py-px text-[10px] tracking-widest text-mist">{EVIDENCE_TYPE_LABEL[inter.type]}</span>
        {cross && (
          <span className="rounded-sm px-1.5 py-px text-[10px] tracking-widest text-accent" style={{ background: 'color-mix(in oklab, var(--color-accent) 12%, transparent)' }}>
            跨篇章 · Part 2
          </span>
        )}
      </header>
      <h4 className="mt-1.5 font-serif text-[15px] font-semibold leading-snug text-foam">{inter.titleZh}</h4>

      {inter.classicalMusic && <ClassicalNote src={inter.classicalMusic} />}
      {inter.literature && <LiteratureNote src={inter.literature} />}

      {/* 歌词切片对照 */}
      <ul className="mt-3 space-y-1.5">
        {inter.references.map((r, i) => {
          const s = allSongById.get(r.songId)
          const c = s ? songColor(s) : 'var(--color-mist)'
          const p3 = isPlagiarismSong(s)
          const on = r.songId === activeSongId
          return (
            <li key={`${r.songId}-${i}`} className="rounded-lg border-l-2 py-1 pl-3" style={{ borderColor: c, background: on ? `color-mix(in oklab, ${c} 8%, transparent)` : undefined }}>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  onClick={() => p3 && focusSong(r.songId)}
                  disabled={!p3}
                  lang="ja"
                  className="font-serif text-[13px] enabled:hover:underline"
                  style={{ color: c }}
                  title={p3 ? '设为当前曲目' : '来自 Part 2 · 时空书信'}
                >
                  {s?.titleJa ?? r.songId}
                </button>
                {!p3 && <span className="text-[10px] text-mist">Part 2</span>}
                {r.timestampSec != null && (
                  <span className="ml-auto inline-flex items-center gap-0.5 font-mono text-[10px] text-mist">
                    <Clock className="size-3" />
                    {fmt(r.timestampSec)}
                  </span>
                )}
              </div>
              {r.lyricJa && (
                <p lang="ja" className="mt-0.5 font-serif text-[13px] leading-relaxed text-foam/90">
                  {r.lyricJa}
                  {r.lyricVerified === false && <UnverifiedTag />}
                </p>
              )}
              <p className={`text-xs leading-relaxed ${r.lyricJa ? 'text-mist' : 'italic text-mist/80'}`}>{r.lyricZh}</p>
            </li>
          )
        })}
      </ul>

      {!compact && <p className="mt-3 text-[13px] leading-relaxed text-foam/80">{inter.analysisZh}</p>}

      {!compact && inter.motifIds.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1">
          {inter.motifIds.map((id) => {
            const m = plagMotifById.get(id)
            return (
              <button key={id} onClick={() => selectMotif(id)} lang="ja" className="rounded-full border border-veil/10 px-2 py-px font-serif text-[11px] text-mist transition hover:border-accent/50 hover:text-accent">
                #{m?.labelJa ?? id}
              </button>
            )
          })}
        </div>
      )}
    </article>
  )
}

/** 乐谱摘录 / 黑胶内页注释：五线谱底纹 + 高音谱号 + 唱片圆标 */
function ClassicalNote({ src }: { src: ClassicalSource }) {
  return (
    <div className="score-staff relative mt-3 overflow-hidden rounded-lg border border-[color-mix(in_oklab,var(--color-accent)_35%,transparent)] bg-[color-mix(in_oklab,var(--color-accent)_6%,transparent)] px-4 pb-3 pt-2.5">
      {/* 唱片圆标 */}
      <svg viewBox="0 0 60 60" className="absolute -right-4 -top-4 size-20 opacity-25" aria-hidden>
        <circle cx="30" cy="30" r="29" fill="var(--color-foam)" />
        {[24, 19, 14].map((r) => (
          <circle key={r} cx="30" cy="30" r={r} fill="none" stroke="var(--color-deep)" strokeWidth="0.6" />
        ))}
        <circle cx="30" cy="30" r="8" fill="var(--color-accent)" />
        <circle cx="30" cy="30" r="1.5" fill="var(--color-deep)" />
      </svg>
      <p className="flex items-center gap-2 text-[10px] uppercase tracking-[0.3em] text-accent">
        <span className="font-serif text-2xl leading-none normal-case" aria-hidden>
          𝄞
        </span>
        Liner Notes · 古典乐致敬
      </p>
      <p className="mt-1 font-display text-lg font-semibold leading-tight text-foam">{src.composer}</p>
      <p className="font-serif text-sm italic text-foam/80">{src.workTitle}</p>
      <p className="mt-2 text-[13px] leading-relaxed text-foam/80">{src.connectionZh}</p>
    </div>
  )
}

/** 文学原型：书页引文 */
function LiteratureNote({ src }: { src: LiteratureSource }) {
  return (
    <div className="bunko-page mt-3 px-4 py-3">
      <p className="flex items-center gap-1.5 text-[11px] tracking-widest text-parchment-ink/60">
        <BookOpen className="size-3.5" /> 文学原型 · {src.author} · {src.workTitle}
      </p>
      {src.originalQuote && (
        <blockquote className="mt-1.5 border-l-2 border-parchment-ink/25 pl-3 font-serif text-[13px] leading-relaxed text-parchment-ink/90">「{src.originalQuote}」</blockquote>
      )}
      <p className="mt-2 text-xs leading-relaxed text-parchment-ink/75">{src.connectionZh}</p>
    </div>
  )
}
