// Part 5 最具辨识度的阅读器：日式 400 字原稿纸 + 先生の红笔添削开关。
//   少年诗稿层（默认）：信件标题、诗稿摘录、来信摘要、关联曲目播放芯片。
//   红笔添削层（开关打开后浮现）：原句朱砂圈注 + 边栏批语 + 「先生の回信」信笺。
//   底部：专内呼应书简芯片、跨篇章回响传送门。
import { AnimatePresence, motion } from 'framer-motion'
import { CornerDownRight, Mail, PenLine, Play, Volume2 } from 'lucide-react'
import { Fragment, type ReactNode } from 'react'
import { NININ_ACT_LABEL, nininLetterById, nininSongById } from '../../data'
import { playNininSong, useNininActiveSongId, useNininPlaying, useNininStore } from '../../store/useNininStore'
import { alpha } from '../../theme'
import type { Correspondence, RedPenNote } from '../../types'
import { CrossArcPortal } from './CrossArcPortal'
import { PERSPECTIVE_META } from './meta'

const CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨']

// ———————— 红笔开关 ————————

export function RedPenToggle({ compact = false }: { compact?: boolean }) {
  const on = useNininStore((s) => s.redPen)
  const toggle = useNininStore((s) => s.toggleRedPen)
  return (
    <button
      role="switch"
      aria-checked={on}
      onClick={toggle}
      title="快捷键 R"
      className={`group inline-flex shrink-0 items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-xs transition ${
        on ? 'border-[var(--redpen)] text-[var(--redpen)]' : 'border-veil/15 text-foam/75 hover:border-[var(--redpen)]/60 hover:text-foam'
      }`}
      style={on ? { background: alpha('var(--redpen)', 0.08), boxShadow: `0 0 18px -6px var(--redpen)` } : undefined}
    >
      {/* 拨杆 */}
      <span className={`relative h-5 w-9 rounded-full transition-colors ${on ? 'bg-[var(--redpen)]' : 'bg-veil/15'}`}>
        <motion.span
          className="absolute top-0.5 grid size-4 place-items-center rounded-full bg-white shadow"
          animate={{ left: on ? 18 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        >
          <PenLine className={`size-2.5 ${on ? 'text-[var(--redpen)]' : 'text-mist'}`} strokeWidth={2.4} />
        </motion.span>
      </span>
      <span className="whitespace-nowrap font-serif tracking-wide">
        {compact ? (on ? '收起红笔' : '先生の红笔') : on ? '收起先生の红笔批注' : '开启先生の红笔批注（添削）'}
      </span>
      {!compact && <kbd className="rounded border border-current/30 px-1 font-sans text-[10px] opacity-60 max-md:hidden">R</kbd>}
    </button>
  )
}

// ———————— 原句圈注 ————————

/** 把正文中出现的 targetPhrase 圈出来；返回渲染节点与「在正文中找到」的批注序号 */
function markPhrases(text: string, notes: RedPenNote[], on: boolean): { nodes: ReactNode; found: Set<number> } {
  const found = new Set<number>()
  const hits: { start: number; end: number; idx: number }[] = []
  notes.forEach((n, idx) => {
    const start = text.indexOf(n.targetPhrase)
    if (start < 0) return
    const end = start + n.targetPhrase.length
    if (hits.some((h) => start < h.end && end > h.start)) return
    hits.push({ start, end, idx })
    found.add(idx)
  })
  hits.sort((a, b) => a.start - b.start)
  const out: ReactNode[] = []
  let cur = 0
  for (const h of hits) {
    out.push(text.slice(cur, h.start))
    out.push(
      <span key={h.idx} className={on ? 'redpen-mark transition-shadow' : ''}>
        {text.slice(h.start, h.end)}
        {on && <sup className="redpen-hand ml-0.5 text-[0.7em]">{CIRCLED[h.idx]}</sup>}
      </span>,
    )
    cur = h.end
  }
  out.push(text.slice(cur))
  return { nodes: out.map((n, i) => <Fragment key={i}>{n}</Fragment>), found }
}

// ———————— 原稿纸 ————————

export function ManuscriptPaper({ letter, footer }: { letter: Correspondence; footer?: ReactNode }) {
  const redPen = useNininStore((s) => s.redPen)
  const { boySubmission: boy, senseiCorrection: sensei } = letter
  const notes = sensei.redPenNotes
  const summary = markPhrases(boy.summaryZh, notes, redPen)
  const excerptZh = boy.excerptZh ? markPhrases(boy.excerptZh, notes, redPen) : null
  const act = NININ_ACT_LABEL[letter.act]

  return (
    <article className="genko-paper overflow-hidden" aria-labelledby={`${letter.id}-title`}>
      {/* 稿纸天头：封筒标签 · 邮戳 / 红笔开关 */}
      <header className="relative flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-dashed border-[color-mix(in_oklab,var(--inkgreen)_25%,transparent)] bg-[var(--genko-paper)]/85 px-5 py-3 backdrop-blur-[2px] max-md:px-4">
        <Postmark order={letter.order} />
        <div className="min-w-0">
          <p className="font-serif text-sm font-semibold tracking-wide text-foam">{letter.envelopeLabel}</p>
          <p className="text-[11px] text-mist">
            {letter.postmarkLabel} · 第 {act.no} 幕 {act.zh}
          </p>
        </div>
        <div className="ml-auto max-sm:ml-0 max-sm:w-full">
          <RedPenToggle />
        </div>
      </header>

      <div className={`grid gap-x-6 px-5 pb-6 pt-5 max-md:px-4 ${redPen ? 'xl:grid-cols-[minmax(0,1fr)_280px]' : ''}`}>
        {/* 少年诗稿层 */}
        <div className="min-w-0">
          <p className="text-[11px] tracking-[0.2em] text-[var(--inkgreen)]">少年の詩稿 · 来信</p>
          <h2 id={`${letter.id}-title`} className="mt-1 font-serif text-[22px] font-semibold leading-snug text-foam max-md:text-xl">
            {letter.titleZh}
          </h2>
          <p lang="ja" className="mt-0.5 font-serif text-sm text-mist">
            {letter.titleJa}
          </p>

          {(boy.excerptJa || boy.excerptZh) && (
            <blockquote className="mt-4 border-l-2 border-[var(--inkgreen)]/50 pl-3 font-serif text-[15px] leading-loose text-foam/90">
              {boy.excerptJa && <p lang="ja">{boy.excerptJa}</p>}
              {excerptZh && <p className="text-foam/75">{excerptZh.nodes}</p>}
            </blockquote>
          )}

          <p className="mt-4 font-serif text-[15px] leading-[2] text-foam/90 max-md:text-[14.5px]">{summary.nodes}</p>

          <SongChips ids={letter.relatedSongIds} />
        </div>

        {/* 红笔添削层：桌面宽屏在稿纸右侧边栏，其余在正文下方 */}
        <AnimatePresence initial={false}>
          {redPen && (
            <motion.aside
              key="redpen"
              aria-label="先生の红笔批注"
              initial={{ opacity: 0, x: 16, height: 0 }}
              animate={{ opacity: 1, x: 0, height: 'auto' }}
              exit={{ opacity: 0, x: 16, height: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="min-w-0 overflow-hidden max-xl:mt-5"
            >
              <div className="border-[var(--redpen)]/30 xl:border-l xl:border-dashed xl:pl-5">
                <p className="redpen-hand text-[13px] tracking-[0.18em]">先生の添削</p>
                <ol className="mt-2 space-y-3">
                  {notes.map((n, i) => (
                    <motion.li
                      key={i}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.12 + i * 0.1, duration: 0.3 }}
                      className="text-sm"
                    >
                      <span className="redpen-mark inline font-serif text-[13px] text-foam">
                        <span className="redpen-hand mr-1">{CIRCLED[i]}</span>
                        {n.targetPhrase}
                      </span>
                      {!summary.found.has(i) && !excerptZh?.found.has(i) && <span className="ml-1 text-[10px] text-mist">（未见于摘要，为整体批注）</span>}
                      <p className="redpen-hand mt-1.5 flex gap-1 text-[14.5px] leading-relaxed">
                        <CornerDownRight className="mt-1 size-3.5 shrink-0 opacity-70" />
                        <span>{n.commentZh}</span>
                      </p>
                    </motion.li>
                  ))}
                </ol>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* 先生の回信：暗红细线信笺 */}
        <AnimatePresence initial={false}>
          {redPen && (
            <motion.section
              key="reply"
              aria-label="先生の回信"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden xl:col-span-2"
            >
              <div
                className="mt-5 rounded-md border border-[var(--redpen)]/35 px-4 py-3"
                style={{
                  background: `repeating-linear-gradient(180deg, transparent 0 27px, ${alpha('var(--redpen)', 0.16)} 27px 28px), ${alpha('var(--redpen)', 0.035)}`,
                }}
              >
                <p className="flex items-center gap-1.5 text-[11px] tracking-[0.2em] text-[var(--redpen)]">
                  <Mail className="size-3.5" /> 先生の回信
                </p>
                <p className="mt-1.5 font-serif text-[14.5px] leading-[28px] text-foam/85">{sensei.replySummaryZh}</p>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {/* 地脚：前后呼应 + 跨篇章回响 */}
      <footer className="space-y-3 border-t border-dashed border-[color-mix(in_oklab,var(--inkgreen)_25%,transparent)] bg-[var(--genko-paper)]/85 px-5 py-4 max-md:px-4">
        {letter.echoEnvelopeIds.length > 0 && <EchoChips ids={letter.echoEnvelopeIds} />}
        {letter.crossArcRef && <CrossArcPortal crossRef={letter.crossArcRef} />}
        {footer}
      </footer>
    </article>
  )
}

/** 序号邮戳：双圈 + 封数 */
function Postmark({ order }: { order: number }) {
  return (
    <span
      aria-label={`第 ${order} 封`}
      className="grid size-11 shrink-0 -rotate-6 place-items-center rounded-full border-2 border-double border-[var(--redpen)]/70 font-serif text-[var(--redpen)]"
    >
      <span className="text-center leading-none">
        <span className="block text-[9px] tracking-widest opacity-80">No.</span>
        <span className="text-base font-semibold">{String(order).padStart(2, '0')}</span>
      </span>
    </span>
  )
}

// ———————— 曲目芯片 / 呼应芯片 ————————

export function SongChips({ ids }: { ids: string[] }) {
  return (
    <div className="mt-5 flex flex-wrap gap-2">
      {ids.map((id) => (
        <SongChip key={id} id={id} />
      ))}
    </div>
  )
}

function SongChip({ id }: { id: string }) {
  const song = nininSongById.get(id)
  const activeId = useNininActiveSongId()
  const playing = useNininPlaying(id)
  if (!song) return null
  const p = PERSPECTIVE_META[song.perspective]
  const active = activeId === id
  return (
    <button
      onClick={() => playNininSong(id)}
      aria-label={`播放 ${song.titleJa}`}
      className={`inline-flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-left transition hover:bg-veil/[0.04] ${active ? 'border-[var(--inkgreen)]/60' : 'border-veil/15'}`}
    >
      <span className="grid size-6 place-items-center rounded-full text-white" style={{ background: p.color }}>
        {playing ? <Volume2 className="size-3" /> : <Play className="size-3 translate-x-px" fill="currentColor" />}
      </span>
      <span className="text-[11px] text-mist">#{String(song.trackNumber).padStart(2, '0')}</span>
      <span lang="ja" className="font-serif text-sm text-foam">
        {song.titleJa}
      </span>
      <span className="text-[10px] text-mist">
        {song.isInstrumental ? '纯音乐' : p.zh}
      </span>
    </button>
  )
}

function EchoChips({ ids }: { ids: string[] }) {
  const openLetter = useNininStore((s) => s.openLetter)
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="text-mist">前后呼应</span>
      {ids.map((id) => {
        const l = nininLetterById.get(id)
        if (!l) return null
        return (
          <button
            key={id}
            onClick={() => openLetter(id)}
            className="inline-flex items-center gap-1.5 rounded-full border border-veil/15 px-2.5 py-1 text-foam/85 transition hover:border-[var(--inkgreen)]/60 hover:text-foam"
          >
            <Mail className="size-3 text-[var(--inkgreen)]" />
            <span className="font-serif">{l.envelopeLabel}</span>
          </button>
        )
      })}
    </div>
  )
}
