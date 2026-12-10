// Part 5 阅读器「原稿用紙と手紙」：木桌上一张刚摊开的对折原稿纸。
//   左页：少年の詩稿（标题、摘录、来信摘要）。
//   右页：先生の頁 —— 打开「先生の朱筆添削」后，朱红批语与回信直接写在格线上，落款盖「添削」「先生」两枚方印；
//     左页里能定位到的原句被手绘圈注 / 波浪线标出，一条朱红曲线跨过中缝指向右页对应的批语。
//   稿纸右后方（xl 以上）：斜插的茶封筒、手写信笺边角、黄铜回形针（均不接收鼠标）。
//   稿纸下方：复古米白曲目胶囊、前后呼应、跨篇章回响传送门。
import { AnimatePresence, motion } from 'framer-motion'
import { Mail, Pause, Play } from 'lucide-react'
import { Fragment, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { NININ_ACT_LABEL, nininLetterById, nininSongById } from '../../data'
import { playNininSong, useNininActiveSongId, useNininPlaying, useNininStore } from '../../store/useNininStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import type { Correspondence, RedPenNote } from '../../types'
import { CrossArcPortal } from './CrossArcPortal'
import { kanjiNo, POSTMARK_ISSUER } from './EnvelopeList'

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
    <span data-mark={idx} className="relative inline-block whitespace-nowrap">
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
// ———————— 原稿用紙と手紙 ————————

export function ManuscriptPaper({ letter, footer }: { letter: Correspondence; footer?: ReactNode }) {
  const redPen = useNininStore((s) => s.redPen)
  const { boySubmission: boy, senseiCorrection: sensei } = letter
  const notes = sensei.redPenNotes
  const summary = markPhrases(boy.summaryZh, notes, redPen)
  const excerptZh = boy.excerptZh ? markPhrases(boy.excerptZh, notes, redPen) : null
  const found = new Set([...summary.found, ...(excerptZh?.found ?? [])])
  const act = NININ_ACT_LABEL[letter.act]
  const paperRef = useRef<HTMLElement>(null)

  return (
    <section className="linen-panel" aria-labelledby={`${letter.id}-title`}>
      {/* 极简顶栏 */}
      <header className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-veil/[0.07] px-5 py-3 max-md:px-4">
        <h2 className="font-serif text-[17px] font-semibold tracking-wide text-foam">原稿用紙と手紙</h2>
        <div className="ml-auto">
          <RedPenToggle />
        </div>
      </header>

      {/* 稿纸台：xl 以上右后方斜插茶封筒、信笺边角与回形针 */}
      <div className="relative px-5 pb-3 pt-5 max-md:px-3 max-md:pt-4 xl:pr-[124px]">
        <DeskProps order={letter.order} />

        <article ref={paperRef} className="genko-paper paper-crease relative z-[1] !rounded-[2px] px-7 py-7 max-md:px-4 max-md:py-5">
          {/* 稿纸外框 */}
          <span aria-hidden className="pointer-events-none absolute inset-[12px] border border-[var(--genko-frame)] max-md:inset-[8px]" />
          {/* 中央纵向对折阴影（双页时） */}
          <span aria-hidden className="paper-fold pointer-events-none absolute inset-y-0 left-1/2 w-24 -translate-x-1/2 max-xl:hidden" />
          <span aria-hidden className="pointer-events-none absolute right-7 top-4 font-serif text-[10px] tracking-[0.25em] text-[var(--inkgreen)]/55 max-md:hidden">
            （20×20）
          </span>

          <div className="relative grid gap-y-6 xl:grid-cols-2 xl:gap-x-20">
            {/* 左页：少年の詩稿 */}
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-2 text-[11px] text-mist">
                <MiniPostmark order={letter.order} />
                <span className="ink-hand text-[14px] text-[var(--ink-blue)]">
                  封筒{kanjiNo(letter.order)}
                  <span className="mx-1 opacity-50">|</span>
                  {letter.envelopeLabel.replace(/^封筒 \d+ · /, '')}
                </span>
                <span>
                  {letter.postmarkLabel} · 第 {act.no} 幕
                </span>
              </p>
              <h3 id={`${letter.id}-title`} className="mt-3 font-serif text-[22px] font-semibold leading-[1.35] text-[var(--ink-blue)] max-md:text-xl">
                {letter.titleZh}
              </h3>
              <p lang="ja" className="mt-0.5 font-serif text-[13px] text-mist">
                {letter.titleJa} · <span className="text-[var(--inkgreen)]">少年の詩稿</span>
              </p>

              {(boy.excerptJa || boy.excerptZh) && (
                <blockquote className="mt-4 border-l-2 border-[var(--inkgreen)]/50 pl-3 font-serif text-[15px] leading-[26px] text-[var(--ink-blue)]">
                  {boy.excerptJa && <p lang="ja">{boy.excerptJa}</p>}
                  {excerptZh && <p className="opacity-80">{excerptZh.nodes}</p>}
                </blockquote>
              )}

              {/* 行距对齐稿纸方格（26px / 手机 22px） */}
              <p className="mt-4 font-serif text-[15px] leading-[26px] tracking-[0.04em] text-[var(--ink-blue)] max-md:text-[14.5px] max-md:leading-[22px]">
                {summary.nodes}
              </p>
            </div>

            {/* 右页：先生の頁（朱筆添削 + 回信，直接写在格线上） */}
            <div className="relative min-w-0 max-xl:border-t max-xl:border-dashed max-xl:border-[var(--genko-frame)] max-xl:pt-5">
              <AnimatePresence mode="wait" initial={false}>
                {redPen ? (
                  <motion.div key="on" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                    <p className="redpen-hand text-[14px] tracking-[0.2em]">先生の添削</p>
                    <ol className="mt-2 space-y-4">
                      {notes.map((n, i) => (
                        <motion.li
                          key={i}
                          data-note={i}
                          initial={{ opacity: 0, x: 8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 0.3 + i * 0.15, duration: 0.35 }}
                        >
                          <p className="flex flex-wrap items-baseline gap-x-1.5 font-serif text-[13px] text-[var(--ink-blue)]/85">
                            <span className="redpen-hand">{CIRCLED[i]}</span>
                            <span>{n.targetPhrase}</span>
                            {!found.has(i) && <span className="redpen-hand text-[11px] opacity-75">· 整体批注</span>}
                          </p>
                          <p className="redpen-hand mt-0.5 text-[16px] leading-[26px] [text-shadow:0_0_0.4px_currentColor] max-md:leading-[22px]">“{n.commentZh}”</p>
                        </motion.li>
                      ))}
                    </ol>

                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.45 + notes.length * 0.15 }} className="relative mt-6 pr-16 max-md:pr-12">
                      <p className="flex items-center gap-1.5 text-[11px] tracking-[0.25em] text-[var(--redpen)]">
                        <Mail className="size-3.5" /> 先生の回信
                      </p>
                      <p className="redpen-hand mt-1 text-[15px] leading-[26px] opacity-90 max-md:leading-[22px]">{sensei.replySummaryZh}</p>
                      {/* 落款：两枚错落的朱砂方印 */}
                      <Seal text="添削" delay={0.6 + notes.length * 0.15} className="absolute -top-2 right-1 size-10 text-[13px] [writing-mode:vertical-rl] max-md:size-9" />
                      <Seal text="先生" delay={0.8 + notes.length * 0.15} className="absolute bottom-0 right-9 size-11 text-[15px] [writing-mode:vertical-rl] max-md:right-6 max-md:size-10" />
                    </motion.div>
                  </motion.div>
                ) : (
                  <motion.div key="off" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex h-full min-h-[180px] flex-col justify-center text-center max-xl:min-h-0 max-xl:py-2">
                    <p className="redpen-hand text-[15px] opacity-40">先生の頁</p>
                    <p className="mx-auto mt-2 max-w-[22em] text-[12.5px] leading-[26px] text-mist">
                      右页尚留白。打开右上角「✒️ 先生の朱筆添削」，先生会在这一页写下批语与回信。
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {redPen && <CrossFoldArrows paperRef={paperRef} deps={[letter.id, notes.length]} />}
        </article>
      </div>

      {/* 曲目胶囊 + 前后呼应 + 跨篇章回响 */}
      <div className="space-y-3 px-5 pb-5 pt-2 max-md:px-3">
        <TrackPills ids={letter.relatedSongIds} />
        {letter.echoEnvelopeIds.length > 0 && <EchoChips ids={letter.echoEnvelopeIds} />}
        {letter.crossArcRef && <CrossArcPortal crossRef={letter.crossArcRef} />}
        {footer}
      </div>
    </section>
  )
}

// ———————— 跨中缝的朱笔指引线 ————————

type Arrow = { i: number; d: string; head: string }

/** 从左页被圈出的原句，画一条朱红曲线跨过中缝，指向右页对应的批语（仅 xl 双页时） */
function CrossFoldArrows({ paperRef, deps }: { paperRef: React.RefObject<HTMLElement | null>; deps: unknown[] }) {
  const [arrows, setArrows] = useState<Arrow[]>([])
  useLayoutEffect(() => {
    const paper = paperRef.current
    if (!paper) return
    const measure = () => {
      if (!window.matchMedia('(min-width: 1280px)').matches) return setArrows([])
      const base = paper.getBoundingClientRect()
      const out: Arrow[] = []
      paper.querySelectorAll<HTMLElement>('[data-mark]').forEach((m) => {
        const i = Number(m.dataset.mark)
        const note = paper.querySelector<HTMLElement>(`[data-note="${i}"]`)
        if (!note) return
        const a = m.getBoundingClientRect()
        const b = note.getBoundingClientRect()
        const x1 = a.right - base.left + 6
        const y1 = a.top - base.top + a.height / 2
        const x2 = b.left - base.left - 8
        const y2 = b.top - base.top + 10
        if (x2 - x1 < 30) return
        const dx = Math.min(80, (x2 - x1) / 2)
        out.push({
          i,
          d: `M${x1} ${y1} C ${x1 + dx} ${y1 + 18}, ${x2 - dx} ${y2}, ${x2} ${y2}`,
          head: `M${x2 - 8} ${y2 - 4.5} L ${x2} ${y2} L ${x2 - 8} ${y2 + 4.5}`,
        })
      })
      setArrows(out)
    }
    measure()
    // 稿纸展开 / 批语滑入的动画结束后再量一次
    const t = window.setTimeout(measure, 750)
    const ro = new ResizeObserver(measure)
    ro.observe(paper)
    return () => {
      window.clearTimeout(t)
      ro.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  if (!arrows.length) return null
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 z-[2] size-full overflow-visible max-xl:hidden">
      {arrows.map((a, k) => (
        <g key={a.i} fill="none" stroke="var(--redpen)" strokeLinecap="round" strokeLinejoin="round">
          <motion.path d={a.d} strokeWidth="1.4" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: 0.85 }} transition={{ ...DRAW, duration: 0.9, delay: 0.35 + k * 0.2 }} />
          <motion.path d={a.head} strokeWidth="1.4" initial={{ opacity: 0 }} animate={{ opacity: 0.85 }} transition={{ delay: 1.1 + k * 0.2 }} />
        </g>
      ))}
    </svg>
  )
}

// ———————— 桌面层叠道具 ————————

/** 稿纸右后方：斜插的茶封筒、露出一角的手写信笺、夹在纸缘的细长黄铜回形针（xl 以上，均不接收鼠标） */
function DeskProps({ order }: { order: number }) {
  return (
    <div aria-hidden className="pointer-events-none max-xl:hidden">
      {/* 手写信笺边角 */}
      <div className="absolute bottom-[4%] right-[6px] z-0 h-[190px] w-[130px] rotate-[9deg] rounded-[2px] bg-[#f7f1e3] shadow-[0_10px_20px_-12px_rgb(60_40_20/0.5)] [background-image:repeating-linear-gradient(180deg,transparent_0_17px,rgb(120_100_80/0.18)_17px_18px)]">
        <svg viewBox="0 0 130 190" className="size-full opacity-55">
          {[30, 48, 66, 84, 102].map((y, i) => (
            <path key={y} d={`M${62 - (i % 2) * 6} ${y} q 8 -5 16 0 t 16 0 t 16 0 t ${12 - i * 2} 0`} fill="none" stroke="#3a3a46" strokeWidth=".8" />
          ))}
        </svg>
      </div>
      {/* 斜插的茶封筒（V 形封口 + 绕线纸扣） */}
      <div className="kraft paper-crease absolute right-[14px] top-[16%] z-0 h-[62%] w-[250px] rotate-[5deg] rounded-[3px] shadow-[0_22px_34px_-18px_var(--kraft-shadow)]">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <path d="M0 0 L 100 0 L 50 38 Z" fill="var(--kraft-deep)" opacity=".9" />
          <path d="M0 100 L 46 56 M100 100 L 54 56" stroke="rgb(60 40 20 / .25)" strokeWidth=".6" vectorEffect="non-scaling-stroke" />
        </svg>
        <svg viewBox="0 0 30 60" className="absolute right-[26%] top-[30%] h-14 w-7">
          <circle cx="15" cy="12" r="6" fill="var(--kraft-light)" stroke="var(--kraft-ink)" strokeOpacity=".4" />
          <path d="M15 12 C 4 22, 26 34, 10 58" fill="none" stroke="var(--kraft-ink)" strokeOpacity=".5" strokeWidth="1" />
        </svg>
        <span className="absolute bottom-3 right-3 font-serif text-[10px] tracking-[0.3em] text-[var(--kraft-ink)]/60 [writing-mode:vertical-rl]">
          封筒{kanjiNo(order)} · {POSTMARK_ISSUER}
        </span>
      </div>
      {/* 细长黄铜回形针：夹在稿纸右缘 */}
      <svg viewBox="0 0 22 78" className="absolute right-[112px] top-[26%] z-[3] h-[78px] w-[22px] rotate-[-62deg] drop-shadow-[0_2px_2px_rgb(0_0_0/0.3)]">
        <defs>
          <linearGradient id="clip-metal" x1="0" x2="1">
            <stop offset="0" stopColor="var(--brass)" />
            <stop offset=".45" stopColor="var(--brass-hi)" />
            <stop offset="1" stopColor="var(--brass)" />
          </linearGradient>
        </defs>
        <path d="M7 58 V 12 a 5 5 0 0 1 10 0 V 66 a 7 7 0 0 1 -14 0 V 20" fill="none" stroke="url(#clip-metal)" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </div>
  )
}

/** 左页小邮戳：封数 */
function MiniPostmark({ order }: { order: number }) {
  return (
    <span aria-label={`第 ${order} 封`} className="grid size-7 shrink-0 -rotate-6 place-items-center rounded-full border border-double border-[var(--redpen)]/70 font-serif text-[11px] font-semibold text-[var(--redpen)] [border-width:3px]">
      {String(order).padStart(2, '0')}
    </span>
  )
}

// ———————— 曲目胶囊 ————————

function TrackPills({ ids }: { ids: string[] }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      {ids.map((id) => (
        <TrackPill key={id} id={id} />
      ))}
    </div>
  )
}

function TrackPill({ id }: { id: string }) {
  const song = nininSongById.get(id)
  const activeId = useNininActiveSongId()
  const playing = useNininPlaying(id)
  const toggle = usePlayerStore((s) => s.toggle)
  if (!song) return null
  const active = activeId === id
  return (
    <button
      onClick={() => (playing ? void toggle() : playNininSong(id))}
      aria-label={playing ? `暂停 ${song.titleJa}` : `播放 ${song.titleJa}`}
      aria-pressed={playing}
      className={`inline-flex items-center gap-2.5 rounded-full border py-1.5 pl-1.5 pr-3 transition ${
        playing
          ? 'border-[var(--redpen)]/45 bg-[var(--card-stock)] shadow-[0_0_0_3px_color-mix(in_oklab,var(--redpen)_10%,transparent),0_6px_18px_-8px_var(--redpen)]'
          : active
            ? 'border-veil/25 bg-[var(--card-stock)] shadow-sm'
            : 'border-veil/12 bg-[var(--card-stock)]/80 hover:border-veil/25 hover:shadow-sm'
      }`}
    >
      <span className="grid size-7 place-items-center rounded-full bg-[var(--ink-blue)] text-[var(--card-stock)]">
        {playing ? <Pause className="size-3.5" fill="currentColor" /> : <Play className="size-3.5 translate-x-px" fill="currentColor" />}
      </span>
      <span lang="ja" className="font-serif text-[15px] text-foam">
        {String(song.trackNumber).padStart(2, '0')}. {song.titleJa}
      </span>
      {song.isInstrumental && <span className="text-[10px] text-mist">Inst.</span>}
      <MiniCassette spinning={playing} />
    </button>
  )
}

/** 迷你磁带：播放中两只盘芯转动 */
function MiniCassette({ spinning }: { spinning: boolean }) {
  return (
    <svg viewBox="0 0 24 16" className="h-4 w-6 text-mist" aria-hidden>
      <rect x=".75" y=".75" width="22.5" height="14.5" rx="2" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <rect x="4" y="4" width="16" height="6" rx="1" fill="none" stroke="currentColor" strokeWidth=".8" />
      {[8, 16].map((cx) => (
        <g key={cx} className={spinning ? 'reel-core reel-spin' : 'reel-core'}>
          <circle cx={cx} cy="7" r="1.9" fill="none" stroke="currentColor" strokeWidth=".9" />
          <path d={`M${cx - 1.9} 7 H ${cx + 1.9}`} stroke="currentColor" strokeWidth=".7" />
        </g>
      ))}
    </svg>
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
