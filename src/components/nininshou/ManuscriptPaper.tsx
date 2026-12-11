// Part 5 阅读器「原稿用紙と手紙」：木桌上一张刚摊开的对折原稿纸。
//   左页：少年来信（手写文楷：居中标题、诗行切片、按句读拆成 2~3 段的来信正文）。
//   右页：先生の頁 —— 打开「先生の朱筆添削」后，朱笔批语错落写在中上部、回信写在中下部，右下角落款区盖两枚方印；
//     左页能定位到的原句被手绘圈注 / 波浪线标出，红曲线跨过中缝指向批语；整体批注则由左页正文旁的竖向大括号引出。
//   稿纸右后方（xl 以上）：斜插的茶封筒、手写信笺边角、黄铜回形针（均不接收鼠标）。
//   稿纸下方：复古米白曲目胶囊、前后呼应、跨篇章回响传送门。
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Mail, Pause, Play } from 'lucide-react'
import { Fragment, useLayoutEffect, useState, type ReactNode } from 'react'
import { nininLetterById, nininSongById } from '../../data'
import { playNininSong, useNininActiveSongId, useNininPlaying, useNininStore } from '../../store/useNininStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import type { Correspondence, RedPenNote } from '../../types'
import { CrossArcPortal } from './CrossArcPortal'
import { kanjiNo, POSTMARK_ISSUER } from './EnvelopeList'

/** 朱笔「描红」：约 0.6s 的落笔曲线，每条批注错开一点；减少动态时直接显示终态 */
const DRAW = { duration: 0.6, ease: [0.65, 0, 0.35, 1] as const }
const STAGGER = 0.14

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
      {!compact && (
        <kbd
          aria-hidden
          className="hidden h-[18px] min-w-[18px] items-center justify-center rounded-[4px] border border-current/30 border-b-2 px-1 font-sans text-[10px] leading-none opacity-60 shadow-[inset_0_-1px_0_rgb(0_0_0/0.06)] transition-opacity group-hover:opacity-90 sm:inline-flex"
        >
          R
        </kbd>
      )}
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
  const reduce = useReducedMotion()
  const circle = idx % 2 === 0
  return (
    <span data-mark={idx} className="relative inline-block whitespace-nowrap">
      {children}
      <svg
        aria-hidden
        className="pointer-events-none absolute overflow-visible"
        style={circle ? { left: -7, top: -4, width: 'calc(100% + 14px)', height: 'calc(100% + 8px)' } : { left: -2, bottom: -5, width: 'calc(100% + 4px)', height: 8 }}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <motion.path
          d={circle ? 'M 6 52 C 4 18, 40 4, 70 8 C 98 12, 100 60, 84 84 C 64 104, 14 98, 4 66 C 0 50, 12 30, 30 22' : 'M0 50 Q 6 10, 12 50 T 24 50 T 36 50 T 48 50 T 60 50 T 72 50 T 84 50 T 100 46'}
          fill="none"
          stroke="var(--redpen)"
          strokeWidth={circle ? 1.5 : 1.7}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
          initial={reduce ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.88 }}
          transition={{ ...DRAW, delay: 0.1 + idx * STAGGER, opacity: { duration: 0.12, delay: 0.1 + idx * STAGGER } }}
        />
      </svg>
    </span>
  )
}

/**
 * 把正文中出现的 targetPhrase 标出来。`used` 记录已经标过的批注序号，
 * 分段调用时同一条批注只在第一次出现的段落里画一次。
 */
function markPhrases(text: string, notes: RedPenNote[], on: boolean, used: Set<number>): ReactNode {
  const hits: { start: number; end: number; idx: number }[] = []
  notes.forEach((n, idx) => {
    if (used.has(idx)) return
    const start = text.indexOf(n.targetPhrase)
    if (start < 0) return
    const end = start + n.targetPhrase.length
    if (hits.some((h) => start < h.end && end > h.start)) return
    hits.push({ start, end, idx })
    used.add(idx)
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
  return out.map((n, i) => <Fragment key={i}>{n}</Fragment>)
}

/** 按句读把来信摘要拆成 2~3 个意群段落（不改动原文，只决定在哪里换段） */
function toParagraphs(text: string): string[] {
  const sentences = text.match(/[^。！？]+[。！？」』”]*|[^。！？]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [text]
  const groups = sentences.length >= 5 ? 3 : sentences.length >= 2 ? 2 : 1
  const per = Math.ceil(sentences.length / groups)
  const out: string[] = []
  for (let i = 0; i < sentences.length; i += per) out.push(sentences.slice(i, i + per).join(''))
  return out
}

// ———————— 朱砂印章 ————————

/** 盖印：从略高处落下、压实时微微回弹，墨色随之饱满 */
function Seal({ text, delay, className = '' }: { text: string; delay: number; className?: string }) {
  const reduce = useReducedMotion()
  return (
    <motion.span
      aria-hidden
      className={`seal ${className}`}
      initial={reduce ? false : { scale: 1.35, opacity: 0, filter: 'blur(1.5px)' }}
      animate={{ scale: [1.35, 0.94, 1], opacity: [0, 1, 0.88], filter: ['blur(1.5px)', 'blur(0px)', 'blur(0px)'] }}
      exit={{ opacity: 0, scale: 0.9 }}
      transition={{ duration: 0.38, times: [0, 0.62, 1], ease: 'easeOut', delay }}
    >
      {text}
    </motion.span>
  )
}

/** 右页右下角的落款区：「添削」大而高、「先生」小而低，错落叠放（预留固定空间，不压任何字） */
function SealSignature({ delay }: { delay: number }) {
  return (
    <div aria-hidden className="relative ml-auto mt-3 h-[78px] w-[86px] shrink-0">
      <Seal text="添削" delay={delay} className="absolute right-0 top-0 size-12 rotate-[6deg] text-[15px] [writing-mode:vertical-rl]" />
      <Seal text="先生" delay={delay + 0.2} className="absolute bottom-0 left-0 size-10 rotate-[-7deg] text-[13px] [writing-mode:vertical-rl]" />
    </div>
  )
}

/** 先生批语的错落位置：像随手写在右页方格空白处（缩进与轻微倾斜各不相同） */
const NOTE_LAYOUT = [
  { ml: '0.4rem', rot: -0.5 },
  { ml: '2.6rem', rot: 0.4 },
  { ml: '1.2rem', rot: -0.3 },
  { ml: '3.2rem', rot: 0.5 },
]

// ———————— 原稿用紙と手紙 ————————

export function ManuscriptPaper({ letter, footer }: { letter: Correspondence; footer?: ReactNode }) {
  const redPen = useNininStore((s) => s.redPen)
  const reduce = useReducedMotion()
  const { boySubmission: boy, senseiCorrection: sensei } = letter
  const notes = sensei.redPenNotes
  const used = new Set<number>()
  const excerptZh = boy.excerptZh ? markPhrases(boy.excerptZh, notes, redPen, used) : null
  const paragraphs = toParagraphs(boy.summaryZh).map((p) => markPhrases(p, notes, redPen, used))
  // 用回调 ref 存进 state：切换信封时稿纸与连线层同时挂载，子组件的布局效果先于父元素的 ref 绑定执行，
  // 用 useRef 会在首次测量时拿到 null；改为元素一出现就触发连线层重新测量。
  const [paperEl, setPaperEl] = useState<HTMLElement | null>(null)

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
      <div className="relative px-5 pb-3 pt-6 max-md:px-3 max-md:pt-4 xl:pr-[92px] 2xl:pr-[124px]">
        <DeskProps order={letter.order} />

        <article ref={setPaperEl} className="genko-paper paper-crease relative z-[1] !rounded-[2px] px-8 py-10 max-md:px-5 max-md:py-7 xl:min-h-[480px]">
          {/* 稿纸外框 */}
          <span aria-hidden className="pointer-events-none absolute inset-[12px] border border-[var(--genko-frame)] max-md:inset-[8px]" />
          {/* 中央纵向对折阴影（双页时） */}
          <span aria-hidden className="paper-fold pointer-events-none absolute inset-y-0 left-1/2 w-24 -translate-x-1/2 max-xl:hidden" />

          <div className="relative grid gap-y-8 xl:min-h-[400px] xl:grid-cols-2 xl:gap-x-16 2xl:gap-x-20">
            {/* 左页：少年来信 */}
            <div className="ink-hand min-w-0 text-[var(--ink-blue)]">
              <h3 id={`${letter.id}-title`} className="text-center text-[23px] leading-[1.45] tracking-[0.06em] max-md:text-[20px]">
                {letter.titleZh}
              </h3>
              <p lang="ja" className="mt-1 text-center text-[13.5px] tracking-[0.08em] opacity-55">
                {letter.titleJa}
              </p>

              {(boy.excerptJa || boy.excerptZh) && (
                <div className="mx-auto mt-7 w-fit space-y-1 text-[16px] leading-9 tracking-[0.1em]">
                  {boy.excerptJa && (
                    <p lang="ja" className="whitespace-pre-line">
                      {boy.excerptJa}
                    </p>
                  )}
                  {excerptZh && <p className="whitespace-pre-line opacity-70">{excerptZh}</p>}
                </div>
              )}

              {/* 意群段落：首行缩进、宽松行距，留出信纸余白 */}
              <div data-letter-body className="mt-7 space-y-4 text-[16.5px] leading-9 tracking-[0.06em] max-md:text-[15.5px] max-md:leading-8">
                {paragraphs.map((p, i) => (
                  <p key={i} className="indent-[2em]">
                    {p}
                  </p>
                ))}
              </div>
            </div>

            {/* 右页：先生の頁 —— 批语错落写在中上部，回信写在中下部，落款盖印 */}
            <div className="relative flex min-w-0 flex-col max-xl:border-t max-xl:border-dashed max-xl:border-[var(--genko-frame)] max-xl:pt-7">
              <AnimatePresence mode="wait" initial={false}>
                {redPen ? (
                  <motion.div key="on" className="flex flex-1 flex-col" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
                    <ol aria-label="先生の朱筆批注" className="space-y-5 pt-2">
                      {notes.map((n, i) => {
                        const pos = NOTE_LAYOUT[i % NOTE_LAYOUT.length]
                        return (
                          <motion.li
                            key={i}
                            data-note={i}
                            aria-label={`批注：${n.targetPhrase}`}
                            className="redpen-hand w-fit max-w-[92%] text-[19px] leading-[1.75] max-md:!ml-0 max-md:text-[17.5px]"
                            style={{ marginLeft: pos.ml }}
                            initial={reduce ? false : { opacity: 0, x: 8, rotate: pos.rot }}
                            animate={{ opacity: 1, x: 0, rotate: pos.rot }}
                            transition={{ delay: 0.3 + i * 0.15, duration: 0.35 }}
                          >
                            {n.commentZh}
                          </motion.li>
                        )
                      })}
                    </ol>

                    <motion.div
                      className="mt-auto flex flex-col pt-8"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.45 + notes.length * 0.15 }}
                    >
                      <p aria-label="先生の回信" className="ink-hand min-w-0 rotate-[-0.3deg] text-[15.5px] leading-8 tracking-[0.04em] text-[var(--redpen)] opacity-90">
                        {sensei.replySummaryZh}
                      </p>
                      <SealSignature delay={0.6 + notes.length * 0.15} />
                    </motion.div>
                  </motion.div>
                ) : (
                  <motion.div key="off" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col items-center justify-center text-center max-xl:py-2">
                    <p className="redpen-hand text-[18px] opacity-35">先生の頁</p>
                    <p className="ink-hand mx-auto mt-2 max-w-[20em] text-[13.5px] leading-8 text-mist">先生的批注尚留白。打开右上角「✒️ 先生の朱筆添削」，先生会在稿纸与下方批注中写下评语与回信。</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {redPen && <CrossFoldArrows paper={paperEl} deps={[letter.id, notes.length]} />}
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

type Stroke = { key: string; d: string; head?: string }

/** 末端略向下勾的手绘箭头曲线（两端之间加一点抖动，避免机械感） */
function handArrow(x1: number, y1: number, x2: number, y2: number, seed: number): Stroke {
  const dx = x2 - x1
  const wob = seed % 2 ? 10 : -8
  const d = `M${x1} ${y1} C ${x1 + dx * 0.3} ${y1 + wob}, ${x1 + dx * 0.62} ${y2 - wob * 1.4}, ${x2} ${y2}`
  return { key: `a${seed}`, d, head: `M${x2 - 9} ${y2 - 5} L ${x2} ${y2} L ${x2 - 8} ${y2 + 5.5}` }
}

/**
 * 叠在稿纸上层的 SVG（仅 xl 双页时）：
 *   被圈出的原句 → 一条手绘红曲线跨过中缝，指向右页对应的批语；
 *   找不到原句的整体批注 → 在左页正文右侧画一道竖向大括号「}」，再从括号尖引线到右页批语。
 */
function CrossFoldArrows({ paper, deps }: { paper: HTMLElement | null; deps: unknown[] }) {
  const reduce = useReducedMotion()
  const [strokes, setStrokes] = useState<Stroke[]>([])
  useLayoutEffect(() => {
    if (!paper) return
    const measure = () => {
      if (!window.matchMedia('(min-width: 1280px)').matches) return setStrokes([])
      const base = paper.getBoundingClientRect()
      const rel = (r: DOMRect) => ({ l: r.left - base.left, r: r.right - base.left, t: r.top - base.top, b: r.bottom - base.top })
      const out: Stroke[] = []
      const notes = [...paper.querySelectorAll<HTMLElement>('[data-note]')]
      const unmatched: HTMLElement[] = []
      for (const note of notes) {
        const i = note.dataset.note!
        const n = rel(note.getBoundingClientRect())
        const mark = paper.querySelector<HTMLElement>(`[data-mark="${i}"]`)
        if (mark) {
          const m = rel(mark.getBoundingClientRect())
          out.push(handArrow(m.r + 8, m.t - 2, n.l - 10, n.t + 14, Number(i)))
        } else unmatched.push(note)
      }
      const body = paper.querySelector<HTMLElement>('[data-letter-body]')
      if (unmatched.length && body) {
        const b = rel(body.getBoundingClientRect())
        const x = b.r + 14
        const top = b.t + 6
        const bot = b.b - 6
        const mid = (top + bot) / 2
        // 竖向大括号：上下两段，中间向右勾出一个尖
        out.push({
          key: 'brace',
          d: `M${x - 6} ${top} Q ${x + 2} ${top}, ${x + 2} ${top + 12} L ${x + 1} ${mid - 10} Q ${x + 1} ${mid}, ${x + 10} ${mid} Q ${x + 1} ${mid}, ${x + 2} ${mid + 10} L ${x + 2} ${bot - 12} Q ${x + 2} ${bot}, ${x - 6} ${bot}`,
        })
        unmatched.forEach((note, k) => {
          const n = rel(note.getBoundingClientRect())
          out.push(handArrow(x + 12, mid, n.l - 10, n.t + 14, 10 + k))
        })
      }
      setStrokes(out)
    }
    measure()
    // 稿纸展开、批语滑入、手写字体加载完成后各再量一次
    const t = window.setTimeout(measure, 800)
    document.fonts?.ready.then(measure)
    const ro = new ResizeObserver(measure)
    ro.observe(paper)
    return () => {
      window.clearTimeout(t)
      ro.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paper, ...deps])
  if (!strokes.length) return null
  // 描红：曲线先落笔划过中缝，箭头紧随其后两笔勾出；减少动态时直接呈现
  const hidden = reduce ? false : ({ pathLength: 0, opacity: 0 } as const)
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 z-[2] size-full overflow-visible max-xl:hidden">
      {strokes.map((s, k) => {
        const delay = 0.35 + k * STAGGER
        return (
          <g key={s.key} fill="none" stroke="var(--redpen)" strokeLinecap="round" strokeLinejoin="round" opacity="0.85">
            <motion.path
              d={s.d}
              strokeWidth="1.5"
              initial={hidden}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ ...DRAW, delay, opacity: { duration: 0.08, delay } }}
            />
            {s.head && (
              <motion.path
                d={s.head}
                strokeWidth="1.5"
                initial={hidden}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.18, ease: 'easeOut', delay: delay + DRAW.duration, opacity: { duration: 0.05, delay: delay + DRAW.duration } }}
              />
            )}
          </g>
        )
      })}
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
      <div className="kraft paper-crease absolute right-[10px] top-[16%] z-0 h-[62%] w-[230px] rotate-[5deg] rounded-[3px] shadow-[0_22px_34px_-18px_var(--kraft-shadow)]">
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
      <svg viewBox="0 0 22 78" className="absolute right-[80px] top-[26%] z-[3] 2xl:right-[112px] h-[78px] w-[22px] rotate-[-62deg] drop-shadow-[0_2px_2px_rgb(0_0_0/0.3)]">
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
