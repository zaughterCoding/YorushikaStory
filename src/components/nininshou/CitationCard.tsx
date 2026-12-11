// 引用の交点・文学解题：厚实微暖的米白卡纸，右上角斜挂一枚细长的弯曲黄铜回形针。
// 衬线大标题 → 曲目芯片 → 浅底原典引文框（作者《作品》· 引文 · 关联）→ 解题正文；角落一枚淡朱小印。
import { ArrowUpRight, BookOpen, Link2 } from 'lucide-react'
import { arcById } from '../../config/arcs'
import { allSongById, nininSongById } from '../../data'
import { useNininStore } from '../../store/useNininStore'
import type { Intertextuality } from '../../types'
import { ReferencePlay } from '../player/ReferencePlay'
import { INTERTEXT_TYPE_LABEL, jumpToArcSong } from './meta'

/** 书名号：数据里已带《》的原样保留，否则补上 */
const bookTitle = (s: string) => (s.includes('《') ? s : `《${s}》`)

/** 角落朱印的两个字，按考据类型取 */
const SEAL_TEXT: Record<string, string> = { literature: '引用', both: '引用', song_echo: '互文' }

/** anchored：作为全馆检索的落点（只在「引用与互文」总览中开启，避免与书简页的同名卡片重复） */
export function CitationCard({ inter, index, anchored = false }: { inter: Intertextuality; index: number; anchored?: boolean }) {
  const focusSong = useNininStore((s) => s.focusSong)
  const cross = inter.arc === 'cross-arc'
  const lit = inter.literature
  const songs = inter.references.map((r) => ({ r, s: allSongById.get(r.songId) })).filter((x) => x.s)
  // 纯音乐的「歌词」栏只是说明文字，不当作摘录
  const lyric = inter.references.find((r) => r.lyricJa || (r.lyricZh && !allSongById.get(r.songId)?.isInstrumental))
  return (
    <article data-anchor={anchored ? `inter-${inter.id}` : undefined} className="library-card mt-5 px-6 pb-5 pt-5 max-sm:px-4" style={{ rotate: index % 2 ? '0.35deg' : '-0.3deg' }}>
      <PaperClip />

      <p className="flex flex-wrap items-center gap-2 pr-12 text-[10px] tracking-[0.2em] text-mist">
        <span>{INTERTEXT_TYPE_LABEL[inter.type]}</span>
        {cross && (
          <span className="inline-flex items-center gap-1 text-[var(--redpen)]">
            <Link2 className="size-3" /> 跨篇章回响
          </span>
        )}
      </p>

      {/* 衬线大标题：《曲》× 作者《原典》 */}
      <h4 className="ink-hand mt-1.5 pr-12 text-[20px] leading-snug tracking-[0.03em] text-[var(--ink-blue)]">
        <span lang="ja">{songs.map(({ s }) => `《${s!.titleJa}》`).join('')}</span>
        {lit && (
          <>
            <span className="mx-1.5 font-normal text-[var(--redpen)]">×</span>
            {lit.author}
            {bookTitle(lit.workTitle)}
          </>
        )}
      </h4>
      <p className="mt-1 text-[12.5px] text-mist">{inter.titleZh.replace(/^.*?：/, '')}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {songs.map(({ r, s }) => {
          const own = nininSongById.has(r.songId)
          const arc = arcById.get(s!.arc)
          return (
            <span key={r.songId} className="inline-flex items-center gap-1">
              <button
                onClick={() => (own ? focusSong(r.songId) : jumpToArcSong(r.songId))}
                title={own ? '在本展厅聚焦' : `前往 Part ${arc?.partNumber} ${arc?.titleZh}`}
                className="inline-flex items-center gap-1 rounded-full border border-veil/15 bg-[var(--genko-paper)]/60 px-2.5 py-0.5 text-[12px] text-[var(--ink-blue)] transition hover:border-[var(--redpen)]/60"
              >
                {!own && <span className="text-[10px] text-[var(--redpen)]">P{arc?.partNumber}</span>}
                <span lang="ja" className="font-serif">
                  {String(s!.trackNumber).padStart(2, '0')}. {s!.titleJa}
                </span>
                {!own && <ArrowUpRight className="size-3 text-mist" />}
              </button>
              {/* 一键试听：不离开本展厅 */}
              <ReferencePlay songId={r.songId} timestampSec={r.timestampSec} color="var(--ink-blue)" />
            </span>
          )
        })}
      </div>

      {/* 浅底原典引文框 */}
      {(lit || lyric) && (
        <div className="mt-4 rounded-[3px] border border-veil/[0.07] bg-[color-mix(in_oklab,var(--genko-paper)_70%,var(--card-stock))] px-4 py-3">
          {lit && (
            <p className="flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink-blue)]/85">
              <BookOpen className="size-3.5 text-[var(--inkgreen)]" />
              {lit.author}
              {bookTitle(lit.workTitle)}
            </p>
          )}
          {lit?.originalQuote && (
            <p className="ink-hand mt-1.5 text-[15px] leading-relaxed text-[var(--ink-blue)]">
              「<span className="underline decoration-[var(--redpen)]/70 decoration-wavy decoration-1 underline-offset-[5px]">{lit.originalQuote}</span>」
            </p>
          )}
          {lyric && (
            <p className="mt-1.5 font-serif text-[13px] leading-relaxed text-[var(--ink-blue)]/80">
              {lyric.lyricJa && <span lang="ja">「{lyric.lyricJa}」</span>}
              {lyric.lyricZh && <span className="text-mist"> {lyric.lyricZh}</span>}
            </p>
          )}
          {lit?.connectionZh && <p className="redpen-hand mt-2 text-[14.5px] leading-relaxed">{lit.connectionZh}</p>}
        </div>
      )}

      <p className="mt-3.5 font-serif text-[13.5px] leading-[1.9] text-[var(--ink-blue)]/85">{inter.analysisZh}</p>
      {/* 淡朱小印：落在卡片右下角的留白里，不压字 */}
      <div className="mt-2 flex justify-end">
        <span aria-hidden className="seal size-8 rotate-[-8deg] text-[11px] opacity-60 [writing-mode:vertical-rl]">
          {cross ? '回響' : SEAL_TEXT[inter.type] ?? '互文'}
        </span>
      </div>
    </article>
  )
}

/** 细长弯曲的黄铜回形针：斜挂在卡片右上角（金属高光 + 投影） */
function PaperClip() {
  return (
    <svg aria-hidden viewBox="0 0 22 84" className="pointer-events-none absolute -top-5 right-5 h-[84px] w-[22px] rotate-[14deg] drop-shadow-[1px_3px_2px_rgb(40_25_10/0.35)]">
      <defs>
        <linearGradient id="card-clip" x1="0" x2="1">
          <stop offset="0" stopColor="var(--brass)" />
          <stop offset=".4" stopColor="var(--brass-hi)" />
          <stop offset=".6" stopColor="#fff6d8" />
          <stop offset="1" stopColor="var(--brass)" />
        </linearGradient>
      </defs>
      <path d="M7 62 V 12 a 5 5 0 0 1 10 0 V 72 a 7.5 7.5 0 0 1 -15 0 V 22" fill="none" stroke="url(#card-clip)" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  )
}
