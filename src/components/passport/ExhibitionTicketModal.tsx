// 观展集章票根：日本当代美术馆入场券式的存根——撕线、票号、初次入馆日期与条形码；
// 主票面陈列六枚展厅印章（已入馆盖印、未入馆为虚线空位，点击即前往），可另存为 2x 纪念票根 PNG。
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { Download, LoaderCircle, X } from 'lucide-react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ARCS } from '../../config/arcs'
import { allSongs } from '../../data'
import { useIsMobile } from '../../hooks/useMediaQuery'
import { usePassportStore } from '../../store/usePassportStore'
import { useRouteStore } from '../../store/useRouteStore'
import { useTheme } from '../../theme'
import { PassportStamp } from './stamps'
import { barcodeBars, exportTicketPng, serializeStamp, STAMP_CAPTION, STAMP_TILT, stampColor, TAGLINE, TICKET_PALETTE } from './ticket'

export function ExhibitionTicketModal() {
  const open = usePassportStore((s) => s.open)
  return <AnimatePresence>{open && <TicketDialog key="exhibition-ticket" />}</AnimatePresence>
}

function curatorNote(n: number) {
  if (n >= ARCS.length) return '六枚印章都已盖满。谢谢你，把这座为夜鹿而设的档案馆从头到尾走了一遍。'
  if (n >= 3) return '已经走过半座档案馆。剩下的展厅不必急，留给下一个夜晚。'
  if (n >= 1) return '墨迹未干。胶片、木箱与卡带，还在前方的走廊里亮着灯。'
  return '票根尚新。六间展厅都还亮着灯，等你推门进去。'
}

/**
 * 撕线处的半圆缺口：两层径向渐变遮罩各管半张（竖撕线分上下、横撕线分左右），
 * 在各自半张的角上挖出半圆——主票面挖撕线一侧，存根挖另一侧。
 */
const notch = (a: string, b: string, perf: 'vertical' | 'horizontal'): CSSProperties => {
  const [p1, p2, size] = perf === 'vertical' ? ['top', 'bottom', '100% 51%'] : ['left', 'right', '51% 100%']
  const layer = (at: string, pos: string) => `radial-gradient(circle 11px at ${at}, #0000 97%, #000) ${pos} / ${size} no-repeat`
  const mask = `${layer(a, p1)}, ${layer(b, p2)}`
  return { mask, WebkitMask: mask }
}

function TicketDialog() {
  const { visitedArcs, listenedSongIds, firstVisitDate, ticketNumber, closeTicket } = usePassportStore()
  const theme = useTheme()
  const isMobile = useIsMobile()
  const reduce = useReducedMotion()
  const p = TICKET_PALETTE[theme]
  const stampsRef = useRef<HTMLUListElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(false)

  const stamped = visitedArcs.length
  const complete = stamped >= ARCS.length
  const { bars, width } = barcodeBars(ticketNumber)

  // 打开即聚焦关闭键、锁滚动、Esc 关闭；关闭后把焦点还给打开前的元素
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    closeRef.current?.focus({ preventScroll: true })
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.isComposing) return
      e.preventDefault()
      usePassportStore.getState().closeTicket()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      if (prev && document.contains(prev)) prev.focus({ preventScroll: true })
    }
  }, [])

  const enter = (arcId: string) => {
    closeTicket()
    useRouteStore.getState().enterArc(arcId)
  }

  const save = async () => {
    if (saving) return
    setSaving(true)
    setSaveError(false)
    try {
      const stampSvgs = new Map<string, string>()
      stampsRef.current?.querySelectorAll<SVGSVGElement>('svg[data-stamp]').forEach((svg) => stampSvgs.set(svg.dataset.stamp ?? '', serializeStamp(svg)))
      await exportTicketPng({ theme, ticketNumber, firstVisitDate, visitedArcs, listened: listenedSongIds.length, totalSongs: allSongs.length, stampSvgs })
    } catch {
      setSaveError(true)
    } finally {
      setSaving(false)
    }
  }

  const vars = { '--tk-ink': p.ink, '--tk-mist': p.mist, '--tk-rule': p.rule, '--tk-gold': p.gold, '--tk-paper': p.paper, color: p.ink } as CSSProperties
  const paper = { background: `linear-gradient(155deg, ${p.paper}, ${p.paper2})` }
  // 桌面：撕线竖向（主票面右侧 / 存根左侧）；手机：撕线横向（主票面底部 / 存根顶部）
  const mainMask = isMobile ? notch('0 100%', '100% 100%', 'horizontal') : notch('100% 0', '100% 100%', 'vertical')
  const stubMask = isMobile ? notch('0 0', '100% 0', 'horizontal') : notch('0 0', '0 100%', 'vertical')

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain">
      <motion.div
        aria-hidden
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={closeTicket}
      />
      <div className="pointer-events-none relative flex min-h-full items-center justify-center p-4 max-md:items-start max-md:px-3 max-md:pb-6 max-md:pt-[calc(env(safe-area-inset-top)+0.75rem)]">
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="passport-title"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14, rotate: -0.6 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="pointer-events-auto relative w-full max-w-[840px] drop-shadow-[0_28px_40px_rgb(0_0_0/0.28)]"
          style={vars}
        >
          <button
            ref={closeRef}
            type="button"
            onClick={closeTicket}
            aria-label="关闭观展票根"
            className="absolute right-3 top-3 z-10 grid size-8 place-items-center rounded-full text-[var(--tk-mist)] transition hover:bg-[var(--tk-rule)] hover:text-[var(--tk-ink)] focus-visible:outline-2 focus-visible:outline-[var(--tk-mist)]"
          >
            <X className="size-4" />
          </button>

          <div className="flex max-md:flex-col">
            {/* 主票面 */}
            <section className="min-w-0 flex-1 rounded-l-2xl p-7 max-md:rounded-b-none max-md:rounded-t-2xl max-md:p-5" style={{ ...paper, ...mainMask }}>
              <p className="pr-8 font-mono text-[10px] uppercase tracking-[0.28em] text-[var(--tk-mist)] md:pr-0">Yorushika Archive · Exhibition Passport</p>
              <h2 id="passport-title" className="mt-2 flex flex-wrap items-baseline gap-x-3 font-serif text-[26px] font-medium tracking-wide max-md:text-[22px]">
                观展集章票根
                <span className="font-display text-base italic text-[var(--tk-mist)]">Exhibition Ticket Stub</span>
              </h2>

              <ul ref={stampsRef} aria-label="展厅印章" className="mt-6 grid grid-cols-3 gap-x-3 gap-y-5 max-md:mt-5 max-md:gap-x-2">
                {ARCS.map((arc, i) => {
                  const visited = visitedArcs.includes(arc.id)
                  const part = `Part ${String(arc.partNumber).padStart(2, '0')}`
                  return (
                    <li key={arc.id} className="flex flex-col items-center text-center">
                      <div className="grid aspect-square w-full max-w-[96px] place-items-center max-md:max-w-[80px]">
                        {visited ? (
                          <motion.div
                            className="size-full"
                            title={`${part} · ${arc.titleZh} · 已盖印`}
                            initial={reduce ? false : { opacity: 0, scale: 1.4 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: 0.15 + i * 0.07, type: 'spring', stiffness: 420, damping: 20 }}
                            style={{ rotate: STAMP_TILT[i] }}
                          >
                            <PassportStamp arcId={arc.id} color={stampColor(arc.id, theme)} paper={p.paper} />
                          </motion.div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => enter(arc.id)}
                            aria-label={`${part} ${arc.titleZh} · 尚未入馆，前往该展厅`}
                            className="group grid size-[78%] place-items-center rounded-xl border border-dashed border-[var(--tk-rule)] text-[var(--tk-mist)] transition-colors hover:border-[var(--tk-mist)] hover:text-[var(--tk-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tk-mist)]"
                          >
                            <span className="leading-tight">
                              <span className="block font-mono text-[9px] tracking-[0.15em]">{part.toUpperCase()}</span>
                              <span className="mt-1 block font-serif text-[11px]">
                                未入馆<span className="opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"> →</span>
                              </span>
                            </span>
                          </button>
                        )}
                      </div>
                      <span className={`mt-1.5 font-mono text-[10px] tracking-wide max-md:text-[9px] ${visited ? '' : 'text-[var(--tk-mist)]'}`}>{STAMP_CAPTION[arc.id]}</span>
                    </li>
                  )
                })}
              </ul>

              {/* 进度与策展手记 */}
              <div className="mt-6 border-t border-[var(--tk-rule)] pt-4">
                <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-serif text-[14px]">
                  <span>
                    已集印章 <span className="font-mono tabular-nums">{stamped} / {ARCS.length}</span>
                  </span>
                  <span aria-hidden className="text-[var(--tk-mist)]">·</span>
                  <span>
                    已聆听曲目 <span className="font-mono tabular-nums">{listenedSongIds.length} / {allSongs.length}</span>
                  </span>
                  {complete && (
                    <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-[var(--tk-gold)] px-3 py-0.5 text-[12px] tracking-[0.12em] text-[var(--tk-gold)] shadow-[inset_0_0_0_3px_color-mix(in_oklab,var(--tk-gold)_12%,transparent)]">
                      ✦ 全馆巡礼达成
                    </span>
                  )}
                </p>
                <p className="mt-2 font-serif text-[13px] italic leading-relaxed text-[var(--tk-mist)]">{curatorNote(stamped)}</p>
              </div>
            </section>

            {/* 存根 */}
            <aside
              className="flex w-[232px] shrink-0 flex-col items-center border-l-2 border-dashed border-[var(--tk-rule)] px-5 pb-6 pt-12 text-center max-md:w-full max-md:flex-row max-md:flex-wrap max-md:items-end max-md:justify-between max-md:gap-y-4 max-md:rounded-b-2xl max-md:border-l-0 max-md:border-t-2 max-md:px-5 max-md:pt-5 md:rounded-r-2xl"
              style={{ ...paper, ...stubMask }}
            >
              <div className="max-md:text-left">
                <p className="font-mono text-[10px] tracking-[0.4em] text-[var(--tk-mist)]">ADMISSION</p>
                <p className="mt-1 font-serif text-[11px] text-[var(--tk-mist)]">入馆券 · 常设展</p>
                <p className="mt-5 font-mono text-[10px] text-[var(--tk-mist)] max-md:mt-3">No.</p>
                <p className="font-display text-[44px] font-semibold leading-none tabular-nums max-md:text-[36px]">{ticketNumber}</p>
                <p className="mt-4 font-serif text-[11px] text-[var(--tk-mist)] max-md:mt-2">初次入馆</p>
                <p className="font-mono text-[15px] tabular-nums">{firstVisitDate}</p>
              </div>
              <div className="mt-6 max-md:mt-0">
                <svg viewBox={`0 0 ${width} 40`} preserveAspectRatio="none" className="h-11 w-[150px] max-md:h-10 max-md:w-[128px]" aria-hidden>
                  {bars.map(([x, w]) => (
                    <rect key={x} x={x} width={w} height="40" fill="currentColor" opacity="0.72" />
                  ))}
                </svg>
                <p className="mt-1 font-mono text-[9px] tracking-[0.3em] text-[var(--tk-mist)]">YRSK {ticketNumber}</p>
              </div>
              <div className="mt-auto w-full pt-6 max-md:pt-0">
                <button
                  type="button"
                  onClick={save}
                  disabled={saving}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-[var(--tk-ink)]/40 px-3 py-2 text-[12px] transition hover:bg-[var(--tk-ink)] hover:text-[var(--tk-paper)] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tk-mist)]"
                >
                  {saving ? <LoaderCircle className="size-3.5 animate-spin motion-reduce:animate-none" /> : <Download className="size-3.5" />}
                  保存纪念票根
                </button>
                <p className="mt-2 font-serif text-[10px] text-[var(--tk-mist)]" role={saveError ? 'alert' : undefined}>
                  {saveError ? '生成失败，请再试一次' : TAGLINE}
                </p>
              </div>
            </aside>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
