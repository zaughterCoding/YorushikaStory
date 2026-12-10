// Part 5 最具辨识度的阅读器：从茶封筒里抽出的日式 400 字原稿纸 + 先生の朱筆添削开关。
//   稿纸：20×20 方格、纸张褶皱、右侧衬着抽出的茶封筒与第二张信签，黄铜回形针夹在天头。
//   少年诗稿层（默认）：信件标题、诗稿摘录、来信摘要。
//   朱筆添削层（开关打开后浮现）：原句上手绘的丸印 / 波浪下划线（framer-motion 描线）、
//     边栏手写批语与指引红线、「添削」「先生」朱砂印章、「先生の回信」信笺。
//   底部：拟物磁带播放条（本封书简曲目）、前后呼应、跨篇章回响传送门。
import { AnimatePresence, motion } from 'framer-motion'
import { Mail, Pause, Play, SkipForward } from 'lucide-react'
import { Fragment, type ReactNode } from 'react'
import { NININ_ACT_LABEL, nininLetterById, nininSongById } from '../../data'
import { playNininSong, useNininActiveSongId, useNininPlaying, useNininStore } from '../../store/useNininStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import type { Correspondence, RedPenNote } from '../../types'
import { CrossArcPortal } from './CrossArcPortal'
import { kanjiNo, POSTMARK_ISSUER } from './EnvelopeList'
import { PERSPECTIVE_META } from './meta'

const CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨']
const DRAW = { duration: 0.7, ease: [0.65, 0, 0.35, 1] as const }

// ———————— 朱筆开关 ————————

export function RedPenToggle({ compact = false }: { compact?: boolean }) {
  const on = useNininStore((s) => s.redPen)
  const toggle = useNininStore((s) => s.toggleRedPen)
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label="先生の朱筆添削"
      onClick={toggle}
      title="快捷键 R"
      className={`group inline-flex shrink-0 items-center gap-2 rounded-full border py-1 pl-2.5 pr-1 text-xs transition ${
        on
          ? 'border-[var(--redpen)] bg-[color-mix(in_oklab,var(--redpen)_8%,transparent)] text-[var(--redpen)] shadow-[0_0_18px_-6px_var(--redpen)]'
          : 'border-veil/20 bg-[var(--genko-paper)] text-foam/80 hover:border-[var(--redpen)]/60 hover:text-foam'
      }`}
    >
      <span aria-hidden>✒️</span>
      <span className="whitespace-nowrap font-serif tracking-wide">{compact ? '朱筆' : '先生の朱筆添削'}</span>
      {!compact && <kbd className="rounded border border-current/30 px-1 font-sans text-[10px] opacity-60 max-md:hidden">R</kbd>}
      {/* ON / OFF 拨杆 */}
      <span className={`relative h-5 w-[46px] rounded-full transition-colors ${on ? 'bg-[var(--redpen)]' : 'bg-veil/15'}`}>
        <span className={`absolute inset-y-0 grid place-items-center text-[9px] font-semibold tracking-wider ${on ? 'left-1.5 text-white' : 'right-1.5 text-mist'}`}>
          {on ? 'ON' : 'OFF'}
        </span>
        <motion.span
          className="absolute top-0.5 size-4 rounded-full bg-white shadow"
          animate={{ left: on ? 28 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
        />
      </span>
    </button>
  )
}

// ———————— 原句朱批：丸印 / 波浪下划线 ————————

/** 在原句上「画」出朱笔痕迹：偶数号圈出（丸印），奇数号划波浪线 */
function InkMark({ idx, children }: { idx: number; children: ReactNode }) {
  const circle = idx % 2 === 0
  return (
    <span className="relative inline-block whitespace-nowrap">
      {children}
      <sup className="redpen-hand ml-0.5 text-[0.7em]">{CIRCLED[idx]}</sup>
      <svg aria-hidden className="pointer-events-none absolute overflow-visible" style={
          circle
            ? { left: -6, top: -5, width: 'calc(100% + 12px)', height: 'calc(100% + 10px)' }
            : { left: -2, bottom: -6, width: 'calc(100% - 6px)', height: 8 }
        } viewBox="0 0 100 100" preserveAspectRatio="none">
        <motion.path
          d={circle ? 'M 6 52 C 4 18, 40 4, 70 8 C 98 12, 100 60, 84 84 C 64 104, 14 98, 4 66 C 0 50, 12 30, 30 22' : 'M0 50 Q 6 10, 12 50 T 24 50 T 36 50 T 48 50 T 60 50 T 72 50 T 84 50 T 100 46'}
          fill="none"
          stroke="var(--redpen)"
          strokeWidth={circle ? 1.6 : 1.8}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.9 }}
          transition={{ ...DRAW, delay: 0.1 + idx * 0.18 }}
        />
      </svg>
    </span>
  )
}

/** 把正文中出现的 targetPhrase 标出来；返回渲染节点与「在正文中找到」的批注序号 */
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
    const phrase = text.slice(h.start, h.end)
    out.push(on ? <InkMark key={h.idx} idx={h.idx}>{phrase}</InkMark> : phrase)
    cur = h.end
  }
  out.push(text.slice(cur))
  return { nodes: out.map((n, i) => <Fragment key={i}>{n}</Fragment>), found }
}

// ———————— 朱砂印章 ————————

function Seal({ text, delay, className = '' }: { text: string; delay: number; className?: string }) {
  return (
    <motion.span
      aria-hidden
      className={`seal ${className}`}
      initial={{ scale: 1.8, opacity: 0, rotate: -18 }}
      animate={{ scale: 1, opacity: 0.88, rotate: -8 }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ type: 'spring', stiffness: 420, damping: 18, delay }}
    >
      {text}
    </motion.span>
  )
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
    <div className="relative md:pr-5">
      {/* 衬底：抽出的茶封筒 + 第二张信签（只在 md 以上露出右缘） */}
      <div aria-hidden className="kraft paper-crease absolute bottom-6 right-0 top-10 w-1/2 rotate-[1.6deg] rounded-[3px] shadow-[0_18px_30px_-16px_var(--kraft-shadow)] max-md:hidden">
        <span className="absolute right-2 top-3 font-serif text-[10px] tracking-[0.3em] text-[var(--kraft-ink)]/70 [writing-mode:vertical-rl]">
          封筒{kanjiNo(letter.order)} · {POSTMARK_ISSUER}
        </span>
      </div>
      <div aria-hidden className="genko-paper absolute bottom-3 right-2.5 top-5 w-1/2 rotate-[0.8deg] max-md:hidden" />

      <article className="genko-paper paper-crease relative" aria-labelledby={`${letter.id}-title`}>
        <PaperClip />

        {/* 稿纸天头：邮戳 · 封筒标签 / 朱筆开关 */}
        {/* 右侧留出回形针的位置，开关不被压住 */}
        <header className="relative flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-[var(--genko-frame)] py-3 pl-5 pr-12 max-md:pl-4 max-md:pr-10">
          <Postmark order={letter.order} />
          <div className="min-w-0">
            <p className="ink-hand text-[17px] leading-tight text-[var(--ink-blue)]">
              封筒{kanjiNo(letter.order)}
              <span className="mx-1.5 text-mist">|</span>
              {letter.envelopeLabel.replace(/^封筒 \d+ · /, '')}
            </p>
            <p className="mt-0.5 text-[11px] text-mist">
              {letter.postmarkLabel} · 第 {act.no} 幕 {act.zh}
            </p>
          </div>
          <div className="ml-auto max-sm:ml-0 max-sm:w-full">
            <RedPenToggle />
          </div>
        </header>

        <div className={`relative grid gap-x-6 px-5 pb-5 pt-5 max-md:px-4 ${redPen ? 'xl:grid-cols-[minmax(0,1fr)_260px]' : ''}`}>
          {/* 少年诗稿层 */}
          <div className="min-w-0">
            <p className="text-[11px] tracking-[0.2em] text-[var(--inkgreen)]">少年の詩稿 · 来信</p>
            <h2 id={`${letter.id}-title`} className="mt-1 font-serif text-[22px] font-semibold leading-snug text-[var(--ink-blue)] max-md:text-xl">
              {letter.titleZh}
            </h2>
            <p lang="ja" className="mt-0.5 font-serif text-sm text-mist">
              {letter.titleJa}
            </p>

            {(boy.excerptJa || boy.excerptZh) && (
              <blockquote className="mt-4 border-l-2 border-[var(--inkgreen)]/50 pl-3 font-serif text-[15px] leading-loose text-[var(--ink-blue)]">
                {boy.excerptJa && <p lang="ja">{boy.excerptJa}</p>}
                {excerptZh && <p className="opacity-80">{excerptZh.nodes}</p>}
              </blockquote>
            )}

            {/* 正文行距对齐稿纸方格（26px），像真的写在格子里 */}
            <p className="mt-4 font-serif text-[15px] leading-[26px] tracking-[0.04em] text-[var(--ink-blue)] max-md:text-[14.5px] max-md:leading-[22px]">
              {summary.nodes}
            </p>
          </div>

          {/* 朱筆添削层：宽屏在稿纸右侧边栏，其余在正文下方 */}
          <AnimatePresence initial={false}>
            {redPen && (
              <motion.aside
                key="redpen"
                aria-label="先生の朱筆批注"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="relative min-w-0 overflow-hidden max-xl:mt-5"
              >
                <div className="relative xl:pl-5">
                  {/* 边栏朱线 */}
                  <motion.span
                    aria-hidden
                    className="absolute left-0 top-0 w-px origin-top bg-[var(--redpen)]/45 max-xl:hidden"
                    style={{ height: '100%' }}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: 0.6 }}
                  />
                  <div className="flex items-center gap-2">
                    <p className="redpen-hand text-[14px] tracking-[0.18em]">先生の添削</p>
                    <Seal text="添削" delay={0.35} className="ml-auto size-9 text-[12px] [writing-mode:vertical-rl]" />
                  </div>
                  <ol className="mt-2 space-y-3.5">
                    {notes.map((n, i) => {
                      const inText = summary.found.has(i) || excerptZh?.found.has(i)
                      return (
                        <motion.li
                          key={i}
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.25 + i * 0.15, duration: 0.35 }}
                          className="relative pl-6"
                        >
                          {/* 指引红线：从批语钩回原句 */}
                          <svg aria-hidden viewBox="0 0 22 30" className="absolute left-0 top-0.5 h-[30px] w-[22px] overflow-visible">
                            <motion.path
                              d="M20 4 C 8 2, 2 10, 4 24 M 1 19 L 4 25 L 8 20"
                              fill="none"
                              stroke="var(--redpen)"
                              strokeWidth="1.3"
                              strokeLinecap="round"
                              initial={{ pathLength: 0 }}
                              animate={{ pathLength: 1 }}
                              transition={{ ...DRAW, delay: 0.3 + i * 0.15 }}
                            />
                          </svg>
                          <span className="font-serif text-[13px] text-[var(--ink-blue)]">
                            <span className="redpen-hand mr-1">{CIRCLED[i]}</span>
                            <span className="underline decoration-[var(--redpen)]/60 decoration-wavy underline-offset-4">{n.targetPhrase}</span>
                          </span>
                          {!inText && <span className="ml-1 text-[10px] text-mist">（整体批注）</span>}
                          <p className="redpen-hand mt-1 text-[15.5px] leading-relaxed [text-shadow:0_0_0.4px_currentColor]">“{n.commentZh}”</p>
                        </motion.li>
                      )
                    })}
                  </ol>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>

          {/* 先生の回信：朱线信笺 + 「先生」印 */}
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
                  className="relative mt-5 rounded-[3px] border border-[var(--redpen)]/35 px-4 py-3 pr-16"
                  style={{
                    background:
                      'repeating-linear-gradient(180deg, transparent 0 27px, color-mix(in oklab, var(--redpen) 16%, transparent) 27px 28px), color-mix(in oklab, var(--redpen) 3.5%, var(--genko-paper))',
                  }}
                >
                  <p className="flex items-center gap-1.5 text-[11px] tracking-[0.2em] text-[var(--redpen)]">
                    <Mail className="size-3.5" /> 先生の回信
                  </p>
                  <p className="mt-1.5 font-serif text-[14.5px] leading-[28px] text-[var(--ink-blue)]/90">{sensei.replySummaryZh}</p>
                  <Seal text="先生" delay={0.55} className="absolute bottom-3 right-3 size-11 text-[15px] [writing-mode:vertical-rl]" />
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>

        {/* 拟物磁带播放条 */}
        <div className="px-5 pb-5 max-md:px-4">
          <CassetteDeck ids={letter.relatedSongIds} />
        </div>

        {/* 地脚：前后呼应 + 跨篇章回响 + 稿纸版权行 */}
        <footer className="space-y-3 border-t border-[var(--genko-frame)] px-5 py-4 max-md:px-4">
          {letter.echoEnvelopeIds.length > 0 && <EchoChips ids={letter.echoEnvelopeIds} />}
          {letter.crossArcRef && <CrossArcPortal crossRef={letter.crossArcRef} />}
          {footer}
          <p aria-hidden className="flex justify-between font-serif text-[10px] tracking-[0.25em] text-[var(--inkgreen)]/60">
            <span>（20×20）</span>
            <span>二人称 原稿用紙</span>
          </p>
        </footer>
      </article>
    </div>
  )
}

/** 黄铜回形针：夹在稿纸天头右上角 */
function PaperClip() {
  return (
    <svg aria-hidden viewBox="0 0 24 64" className="pointer-events-none absolute -top-4 right-4 z-10 h-16 w-6 drop-shadow-[0_2px_2px_rgb(0_0_0/0.3)] max-md:right-3 max-md:h-12">
      <defs>
        <linearGradient id="brass" x1="0" x2="1">
          <stop offset="0" stopColor="var(--brass-hi)" />
          <stop offset=".5" stopColor="var(--brass)" />
          <stop offset="1" stopColor="var(--brass-hi)" />
        </linearGradient>
      </defs>
      <path d="M8 40 V 10 a 6 6 0 0 1 12 0 V 50 a 8 8 0 0 1 -16 0 V 16" fill="none" stroke="url(#brass)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  )
}

/** 圆形邮戳：发行字样 + 封数 */
function Postmark({ order }: { order: number }) {
  return (
    <span
      aria-label={`第 ${order} 封`}
      className="relative grid size-12 shrink-0 -rotate-6 place-items-center rounded-full border-2 border-double border-[var(--redpen)]/75 font-serif text-[var(--redpen)]"
    >
      <span className="text-center leading-none">
        <span className="block text-[7px] tracking-tight opacity-80">{POSTMARK_ISSUER}</span>
        <span className="text-base font-semibold">{String(order).padStart(2, '0')}</span>
      </span>
    </span>
  )
}

// ———————— 拟物磁带播放条 ————————

function CassetteDeck({ ids }: { ids: string[] }) {
  const activeId = useNininActiveSongId()
  const loadedSongId = usePlayerStore((s) => s.loadedSongId)
  const playing = usePlayerStore((s) => s.playing)
  const toggle = usePlayerStore((s) => s.toggle)
  const current = ids.includes(activeId) ? activeId : ids[0]
  const song = nininSongById.get(current)
  const spinning = playing && !!loadedSongId && ids.includes(loadedSongId)
  const curPlaying = useNininPlaying(current)
  if (!song) return null
  const next = ids[(ids.indexOf(current) + 1) % ids.length]
  return (
    <div className="relative flex items-center gap-3 rounded-[10px] border border-black/30 bg-[var(--tape)] p-2.5 pr-3 text-[#e9e2d2] shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_10px_24px_-14px_rgb(0_0_0/0.7)] max-sm:flex-wrap">
      {/* 卡带窗：两只磁带盘 */}
      <div className="flex shrink-0 items-center gap-1.5 rounded-md bg-black/45 px-2 py-1.5 shadow-[inset_0_2px_4px_rgb(0_0_0/0.6)]">
        {[0, 1].map((i) => (
          <svg key={i} viewBox="0 0 24 24" className={`size-7 ${spinning ? 'reel-spin' : ''}`} aria-hidden>
            <circle cx="12" cy="12" r="11" fill="#3a2f27" />
            <circle cx="12" cy="12" r={i === 0 ? 9 : 6.5} fill="#5a4636" />
            <circle cx="12" cy="12" r="4" fill="#ddd2bd" />
            {[0, 60, 120, 180, 240, 300].map((a) => (
              <rect key={a} x="11.3" y="8.6" width="1.4" height="2" fill="#3a2f27" transform={`rotate(${a} 12 12)`} />
            ))}
          </svg>
        ))}
      </div>

      {/* 卡带标签：手写曲目 */}
      <div className="min-w-0 flex-1 rounded-[3px] bg-[#f3ead6] px-2.5 py-1 max-sm:order-first max-sm:basis-full text-[#2a2420] shadow-[inset_0_-2px_0_var(--redpen)]">
        <p className="text-[9px] tracking-[0.3em] text-[#2a2420]/55">SIDE A · 封筒の曲</p>
        <div className="flex flex-wrap gap-x-3 gap-y-0.5">
          {ids.map((id) => {
            const s = nininSongById.get(id)
            if (!s) return null
            const on = id === current
            return (
              <button
                key={id}
                onClick={() => playNininSong(id)}
                aria-label={`播放 ${s.titleJa}`}
                className={`ink-hand text-left text-[15px] transition sm:whitespace-nowrap ${on ? 'text-[var(--redpen)]' : 'text-[#2a2420]/70 hover:text-[#2a2420]'}`}
              >
                <span lang="ja">
                  {String(s.trackNumber).padStart(2, '0')}. {s.titleJa}
                </span>
                {s.isInstrumental && <span className="ml-1 text-[10px] opacity-60">（Inst.）</span>}
                {on && <span className="ml-1 text-[10px]" style={{ color: PERSPECTIVE_META[s.perspective].color }}>{PERSPECTIVE_META[s.perspective].zh}</span>}
              </button>
            )
          })}
        </div>
      </div>

      {/* 机械按键 */}
      <div className="flex shrink-0 items-center gap-1.5 max-sm:ml-auto">
        <button
          onClick={() => (curPlaying ? void toggle() : playNininSong(current))}
          aria-label={curPlaying ? '暂停' : `播放 ${song.titleJa}`}
          className="grid size-9 place-items-center rounded-md border-b-2 border-black/60 bg-gradient-to-b from-[#4a4f58] to-[#30343b] text-[#f3ead6] transition active:translate-y-px active:border-b"
        >
          {curPlaying ? <Pause className="size-4" fill="currentColor" /> : <Play className="size-4 translate-x-px" fill="currentColor" />}
        </button>
        {ids.length > 1 && (
          <button
            onClick={() => playNininSong(next)}
            aria-label="下一曲"
            className="grid size-9 place-items-center rounded-md border-b-2 border-black/60 bg-gradient-to-b from-[#4a4f58] to-[#30343b] text-[#f3ead6] transition active:translate-y-px active:border-b"
          >
            <SkipForward className="size-4" fill="currentColor" />
          </button>
        )}
      </div>
    </div>
  )
}

// ———————— 呼应芯片 ————————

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
            className="kraft inline-flex items-center gap-1.5 rounded-[3px] px-2.5 py-1 shadow-sm transition hover:-translate-y-px"
          >
            <Mail className="size-3" />
            <span className="ink-hand text-[13px]">封筒{kanjiNo(l.order)}</span>
            <span className="opacity-75">{l.envelopeLabel.replace(/^封筒 \d+ · /, '')}</span>
          </button>
        )
      })}
    </div>
  )
}
