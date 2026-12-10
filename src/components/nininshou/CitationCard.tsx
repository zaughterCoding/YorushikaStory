// 引用与文学解题：复古图书借阅卡 / 档案便签。黄铜夹夹在卡顶，左侧朱线边栏竖排「図書カード」，
// 横格里依次是 曲目 · 原典 · 摘录对比，先生的朱笔在「关联」一栏划线批注。
import { ArrowUpRight, Link2 } from 'lucide-react'
import { arcById } from '../../config/arcs'
import { allSongById, nininSongById } from '../../data'
import { useNininStore } from '../../store/useNininStore'
import type { Intertextuality } from '../../types'
import { INTERTEXT_TYPE_LABEL, jumpToArcSong } from './meta'

/** 书名号：数据里已带《》的原样保留，否则补上 */
const bookTitle = (s: string) => (s.includes('《') ? s : `《${s}》`)

export function CitationCard({ inter, index }: { inter: Intertextuality; index: number }) {
  const focusSong = useNininStore((s) => s.focusSong)
  const cross = inter.arc === 'cross-arc'
  const lit = inter.literature
  const no = inter.id.match(/(\d+)$/)?.[1] ?? String(index + 1)
  const songs = inter.references.map((r) => ({ r, s: allSongById.get(r.songId) })).filter((x) => x.s)
  // 纯音乐的「歌词」栏只是说明文字，不当作摘录
  const lyric = inter.references.find((r) => r.lyricJa || (r.lyricZh && !allSongById.get(r.songId)?.isInstrumental))
  return (
    <article className="library-card mt-4 pb-4 pl-[58px] pr-4 pt-6 max-sm:pl-[50px]" style={{ rotate: index % 2 ? '0.6deg' : '-0.5deg' }}>
      <BrassClip />
      {/* 左侧边栏：竖排卡名 + 编号 */}
      <div aria-hidden className="absolute bottom-3 left-0 top-6 flex w-[46px] max-sm:w-[40px] flex-col items-center gap-2 text-[var(--redpen)]">
        <span className="font-serif text-[11px] tracking-[0.35em] [writing-mode:vertical-rl]">図書カード</span>
        <span className="font-serif text-[10px] tabular-nums opacity-80">No.{no}</span>
      </div>

      <p className="flex flex-wrap items-center gap-2 text-[10px] tracking-[0.2em] text-mist">
        <span>LIBRARY CARD</span>
        <span className="rounded-[2px] border border-current/30 px-1.5 py-px tracking-wider">{INTERTEXT_TYPE_LABEL[inter.type]}</span>
        {cross && (
          <span className="inline-flex items-center gap-1 text-[var(--redpen)]">
            <Link2 className="size-3" /> 跨篇章回响
          </span>
        )}
      </p>

      {/* 标题行：《曲》× 作者《原典》 */}
      <h4 className="mt-1.5 font-serif text-[16px] leading-[28px] text-[var(--ink-blue)]">
        <span lang="ja">{songs.map(({ s }) => `《${s!.titleJa}》`).join('')}</span>
        {lit && (
          <>
            <span className="mx-1 text-[var(--redpen)]">×</span>
            {lit.author}{bookTitle(lit.workTitle)}
          </>
        )}
      </h4>
      <p className="text-[12.5px] leading-[28px] text-mist">{inter.titleZh.replace(/^.*?：/, '')}</p>

      {/* 借阅栏：曲目 */}
      <Row label="曲目">
        <span className="flex flex-wrap gap-1.5">
          {songs.map(({ r, s }) => {
            const own = nininSongById.has(r.songId)
            const arc = arcById.get(s!.arc)
            return (
              <button
                key={r.songId}
                onClick={() => (own ? focusSong(r.songId) : jumpToArcSong(r.songId))}
                title={own ? '在本展厅聚焦' : `前往 Part ${arc?.partNumber} ${arc?.titleZh}`}
                className="inline-flex items-center gap-1 rounded-[2px] border border-[var(--ink-blue)]/20 bg-[var(--genko-paper)]/70 px-1.5 text-[12px] leading-5 text-[var(--ink-blue)] transition hover:border-[var(--redpen)]/60"
              >
                {!own && <span className="text-[10px] text-[var(--redpen)]">P{arc?.partNumber}</span>}
                <span lang="ja" className="font-serif">
                  {String(s!.trackNumber).padStart(2, '0')}. {s!.titleJa}
                </span>
                {!own && <ArrowUpRight className="size-3 text-mist" />}
              </button>
            )
          })}
        </span>
      </Row>

      {/* 摘录对比：歌词切片 ↔ 原典引文 */}
      {(lyric || lit?.originalQuote) && (
        <Row label="摘录">
          <span className="grid gap-x-3 sm:grid-cols-2">
            {lyric && (
              <span className="font-serif text-[13px] leading-[28px] text-[var(--ink-blue)]/85">
                {lyric.lyricJa && <span lang="ja">「{lyric.lyricJa}」</span>}
                {lyric.lyricZh && <span className="text-mist"> {lyric.lyricZh}</span>}
              </span>
            )}
            {lit?.originalQuote && (
              <span className="font-serif text-[13px] leading-[28px] text-[var(--ink-blue)]">
                「<span className="underline decoration-[var(--redpen)] decoration-wavy decoration-1 underline-offset-[5px]">{lit.originalQuote}</span>」
              </span>
            )}
          </span>
        </Row>
      )}

      {/* 关联：先生的朱笔 */}
      {lit?.connectionZh && (
        <Row label="关联">
          <span className="redpen-hand text-[14.5px] leading-[28px]">{lit.connectionZh}</span>
        </Row>
      )}

      <p className="mt-1 text-[13px] leading-[28px] text-[var(--ink-blue)]/85">{inter.analysisZh}</p>
    </article>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[34px_minmax(0,1fr)] items-start gap-2 py-0.5">
      <span className="pt-[5px] text-[10px] tracking-[0.2em] text-[var(--redpen)]/85">{label}</span>
      <span className="min-h-[28px] pt-[4px]">{children}</span>
    </div>
  )
}

/** 黄铜长尾夹：夹在卡片顶边 */
function BrassClip() {
  return (
    <svg aria-hidden viewBox="0 0 60 34" className="absolute -top-4 left-1/2 h-[34px] w-[60px] -translate-x-1/2 drop-shadow-[0_2px_2px_rgb(0_0_0/0.3)]">
      <defs>
        <linearGradient id="clip-brass" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--brass-hi)" />
          <stop offset="1" stopColor="var(--brass)" />
        </linearGradient>
      </defs>
      <path d="M18 14 C 12 2, 22 0, 24 10 M42 14 C 48 2, 38 0, 36 10" fill="none" stroke="var(--brass)" strokeWidth="2" strokeLinecap="round" />
      <rect x="10" y="12" width="40" height="18" rx="2" fill="url(#clip-brass)" />
      <rect x="10" y="12" width="40" height="3" rx="1.5" fill="rgb(255 255 255 / 0.35)" />
    </svg>
  )
}
