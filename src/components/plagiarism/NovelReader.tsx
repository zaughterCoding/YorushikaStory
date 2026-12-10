// 文库本小说章节阅读卡：仿日式文库本内页——页眉（书名 / 时代）、视角徽章、日中双标题、
// 竖排日文摘录（窄屏改横排）、中文剧情剖析、关联曲目一键播放、前后呼应章节芯片与翻页。
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { plagChapterById, plagChapters, plagSongById } from '../../data'
import { playPlagSong, usePlagActiveSongId, usePlagiarismStore } from '../../store/usePlagiarismStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import type { ChapterPerspective } from '../../types'
import { SIDE_COLOR } from '../map/geo'
import { PERSPECTIVE_LABEL, SIDE_META, shortTitleZh } from './meta'

const PERSPECTIVE_TONE: Record<ChapterPerspective, string> = {
  thief: 'var(--color-side-a)',
  boy: 'var(--color-side-b)',
  narrator: 'var(--color-mist)',
}

export function NovelReader({ className = '' }: { className?: string }) {
  const chapterId = usePlagiarismStore((s) => s.activeChapterId)
  const stepChapter = usePlagiarismStore((s) => s.stepChapter)
  const selectChapter = usePlagiarismStore((s) => s.selectChapter)
  const ch = plagChapterById.get(chapterId)!
  const index = plagChapters.findIndex((c) => c.id === ch.id)
  const sideColor = SIDE_COLOR[ch.side]

  return (
    <article className={`bunko-page relative overflow-hidden ${className}`} aria-label={`小说档案：${ch.titleJa}`}>
      {/* 书脊侧的装订阴影 + 面色细条 */}
      <span aria-hidden className="absolute inset-y-0 left-0 w-1" style={{ background: sideColor, opacity: 0.75 }} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={ch.id}
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -14 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="px-6 pb-5 pt-4 sm:px-8"
        >
          {/* 页眉 */}
          <header className="flex items-center justify-between border-b border-[var(--paper-rule)] pb-2 text-[10px] tracking-[0.2em] text-parchment-ink/55">
            <span lang="ja" className="font-serif">
              ヨルシカ『{SIDE_META[ch.side].ja}』· 第{index + 1}章
            </span>
            <span className="font-serif" style={{ color: sideColor }}>
              {ch.eraLabel}
            </span>
          </header>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span
              className="rounded-sm border px-1.5 py-px text-[11px] tracking-widest"
              style={{ borderColor: `color-mix(in oklab, ${PERSPECTIVE_TONE[ch.perspective]} 55%, transparent)`, color: PERSPECTIVE_TONE[ch.perspective] }}
            >
              视角 · {PERSPECTIVE_LABEL[ch.perspective]}
            </span>
            <span className="font-display text-xs tracking-wider" style={{ color: sideColor }}>
              Side {ch.side}
            </span>
          </div>
          <h3 lang="ja" className="mt-2 font-serif text-2xl font-semibold leading-snug tracking-wide max-md:text-xl">
            {ch.titleJa}
          </h3>
          <p className="mt-1 font-serif text-sm text-parchment-ink/70">{ch.titleZh}</p>

          {/* 正文：竖排摘录（右）+ 剖析（左），窄屏摘录改横排置顶 */}
          <div className="mt-5 grid gap-5 md:grid-cols-[minmax(0,1fr)_auto]">
            {ch.excerptJa && (
              <blockquote
                lang="ja"
                className="order-first border-y border-[var(--paper-rule)] py-3 font-serif text-[15px] leading-[2] tracking-[0.08em] text-parchment-ink/90 md:order-last md:max-h-64 md:border-x md:border-y-0 md:px-3 md:py-1 md:[writing-mode:vertical-rl]"
              >
                「{ch.excerptJa}」
              </blockquote>
            )}
            <p className="indent-[2em] font-serif text-[14px] leading-[1.95] text-parchment-ink/85">{ch.summaryZh}</p>
          </div>

          {/* 关联曲目 */}
          <section className="mt-5">
            <h4 className="text-[11px] tracking-[0.2em] text-parchment-ink/55">关联曲目</h4>
            <ul className="mt-1.5 space-y-1">
              {ch.relatedSongIds.map((id) => (
                <SongRow key={id} id={id} />
              ))}
            </ul>
          </section>

          {/* 前后呼应 */}
          {ch.echoChapterIds.length > 0 && (
            <section className="mt-4">
              <h4 className="text-[11px] tracking-[0.2em] text-parchment-ink/55">前后呼应</h4>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {ch.echoChapterIds.map((eid) => {
                  const e = plagChapterById.get(eid)!
                  const ec = SIDE_COLOR[e.side]
                  return (
                    <button
                      key={eid}
                      onClick={() => selectChapter(eid)}
                      className="rounded-full border px-2.5 py-0.5 text-xs transition hover:-translate-y-px"
                      style={{ borderColor: `color-mix(in oklab, ${ec} 45%, transparent)`, color: ec }}
                    >
                      ↺ {e.eraLabel} · {shortTitleZh(e.titleZh)}
                    </button>
                  )
                })}
              </div>
            </section>
          )}
        </motion.div>
      </AnimatePresence>

      {/* 翻页 */}
      <footer className="flex items-center justify-between border-t border-[var(--paper-rule)] px-4 py-2 text-xs text-parchment-ink/60">
        <button onClick={() => stepChapter(-1)} disabled={index === 0} className="inline-flex items-center gap-1 rounded px-2 py-1.5 transition hover:text-parchment-ink disabled:opacity-30">
          <ChevronLeft className="size-4" /> 前一章
        </button>
        <span className="font-mono">
          — {index + 1} / {plagChapters.length} —
        </span>
        <button
          onClick={() => stepChapter(1)}
          disabled={index === plagChapters.length - 1}
          className="inline-flex items-center gap-1 rounded px-2 py-1.5 transition hover:text-parchment-ink disabled:opacity-30"
        >
          后一章 <ChevronRight className="size-4" />
        </button>
      </footer>
    </article>
  )
}

function SongRow({ id }: { id: string }) {
  const s = plagSongById.get(id)!
  const activeId = usePlagActiveSongId()
  const focusSong = usePlagiarismStore((st) => st.focusSong)
  const playing = usePlayerStore((st) => st.playing && st.loadedSongId === id)
  const c = SIDE_COLOR[s.side]
  const on = id === activeId
  return (
    <li
      className="flex items-center gap-2 rounded-md px-2 py-1 transition"
      style={{ background: on ? `color-mix(in oklab, ${c} 10%, transparent)` : undefined }}
    >
      <button onClick={() => focusSong(id)} className="flex min-w-0 flex-1 items-baseline gap-2 text-left">
        <span className="font-mono text-[10px]" style={{ color: c }}>
          {s.side}
          {String(s.trackNumber).padStart(2, '0')}
        </span>
        <span lang="ja" className="truncate font-serif text-sm" style={{ color: on ? c : undefined }}>
          {s.titleJa}
        </span>
        <span className="truncate text-[11px] text-parchment-ink/55">{s.titleZh}</span>
        {s.isInstrumental && <span className="shrink-0 rounded-sm border border-current px-1 text-[9px] text-parchment-ink/45">Inst.</span>}
      </button>
      <button
        onClick={() => (playing ? usePlayerStore.getState().toggle() : playPlagSong(id))}
        className="grid size-7 shrink-0 place-items-center rounded-full transition hover:scale-105"
        style={{ background: c, color: 'var(--color-parchment)' }}
        aria-label={playing ? `暂停「${s.titleJa}」` : `播放「${s.titleJa}」`}
      >
        {playing ? <Pause className="size-3.5 fill-current" /> : <Play className="size-3.5 translate-x-px fill-current" />}
      </button>
    </li>
  )
}
