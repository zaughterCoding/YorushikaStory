// Part 5 · 拆信导览（6 站）：深夜书桌上只留一盏台灯、一封拆开的信。
// 左侧是本站书简（可「偷看」先生的红笔批注），右侧是导览旁白、一键播歌与本站考据。
// 背后的「书简与原稿」同步拆开本站书简，结束导览后即可接着读。
import { AnimatePresence, motion } from 'framer-motion'
import { BookOpen, ChevronDown, ChevronLeft, ChevronRight, CornerDownRight, MailOpen, Pause, PenLine, Play, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { nininIntertextById, nininLetterById, nininSongById } from '../../data'
import { nininTourStops } from '../../data/arcs/nininshou/tourStops'
import { playNininSong, useNininPlaying, useNininStore } from '../../store/useNininStore'
import { usePlayerStore } from '../../store/usePlayerStore'
import type { Correspondence } from '../../types'

/** 台灯朱红与纸色：导览层固定为深夜书房配色，与站点主题无关 */
const LAMP = '#e86a63'
const INK = '#7fb3a2'

export function NininTourButton() {
  const startTour = useNininStore((s) => s.startTour)
  return (
    <button
      onClick={startTour}
      title={`拆信导览（${nininTourStops.length} 站）`}
      aria-label="开启拆信导览"
      className="flex h-10 items-center gap-1.5 rounded-xl border border-veil/10 bg-veil/[0.04] px-3 text-sm text-foam/85 transition hover:border-veil/20 hover:text-foam max-md:w-10 max-md:justify-center max-md:px-0 md:h-[52px]"
    >
      <MailOpen className="size-4 text-accent" />
      <span className="hidden whitespace-nowrap font-serif xl:inline">拆信导览</span>
    </button>
  )
}

export function NininTour() {
  const index = useNininStore((s) => s.tourIndex)
  const go = useNininStore((s) => s.goTourStop)
  const end = useNininStore((s) => s.endTour)

  useEffect(() => {
    if (index === null) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') end()
      else if (e.key === 'ArrowRight' && index < nininTourStops.length - 1) go(index + 1)
      else if (e.key === 'ArrowLeft' && index > 0) go(index - 1)
    }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [index, go, end])

  const stop = index === null ? null : nininTourStops[index]
  const letter = stop ? nininLetterById.get(stop.letterId) : undefined
  const last = index === nininTourStops.length - 1

  return (
    <AnimatePresence>
      {stop && letter && (
        <motion.div
          key="ninin-tour"
          role="dialog"
          aria-modal="true"
          aria-label={`拆信导览 第 ${index! + 1} 站：${stop.titleZh}`}
          className="fixed inset-0 z-[45] flex flex-col overflow-y-auto bg-[#0b0e13]/[0.95] text-[#e7e2d7] backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.4 }}
        >
          {/* 台灯光晕 */}
          <div
            aria-hidden
            className="pointer-events-none fixed left-[22%] top-[-10%] h-[80vh] w-[70vw] rounded-full blur-[120px]"
            style={{ background: `radial-gradient(circle, ${LAMP}22, transparent 65%)` }}
          />
          <header className="relative mx-auto flex w-full max-w-6xl items-center gap-4 px-4 pt-[calc(env(safe-area-inset-top)+1rem)] md:px-8 md:pt-6">
            <div className="flex flex-1 gap-1">
              {nininTourStops.map((s, i) => (
                <button
                  key={s.id}
                  onClick={() => go(i)}
                  className="h-1 flex-1 rounded-full transition hover:opacity-80"
                  style={{ background: i <= index! ? LAMP : 'rgb(255 255 255 / 0.15)' }}
                  aria-label={`第 ${i + 1} 站：${s.titleZh}`}
                  aria-current={i === index ? 'step' : undefined}
                />
              ))}
            </div>
            <button onClick={end} className="grid size-9 place-items-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white" aria-label="结束导览">
              <X className="size-5" />
            </button>
          </header>

          <AnimatePresence mode="wait">
            <motion.main
              key={stop.id}
              className="relative mx-auto grid w-full max-w-6xl flex-1 items-center gap-6 px-4 py-6 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:gap-10 md:px-8 md:py-10"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35 }}
            >
              <TourLetter letter={letter} />
              <GuideCard stopIndex={index!} />
            </motion.main>
          </AnimatePresence>

          <footer className="relative mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] md:px-8 md:pb-6">
            <button
              onClick={() => go(index! - 1)}
              disabled={index === 0}
              className="inline-flex h-10 items-center gap-1 rounded-full px-3 text-sm text-white/65 transition hover:text-white disabled:opacity-30"
            >
              <ChevronLeft className="size-4" /> 上一封
            </button>
            <span className="text-[11px] tracking-[0.25em] text-white/40 max-sm:hidden">ESC 退出 · ← → 翻信</span>
            <button
              onClick={() => (last ? end() : go(index! + 1))}
              className="inline-flex h-10 items-center gap-1 rounded-full px-5 font-serif text-sm text-[#11151b] transition hover:brightness-110"
              style={{ background: LAMP }}
            >
              {last ? '合上信封，回到书桌' : '拆下一封'}
              {!last && <ChevronRight className="size-4" />}
            </button>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** 本站书简：深夜稿纸 + 「偷看先生の红笔批注」 */
function TourLetter({ letter }: { letter: Correspondence }) {
  const [peek, setPeek] = useState(false)
  return (
    <article
      className="relative mx-auto w-full max-w-[620px] rounded-lg border border-white/[0.08] p-5 shadow-[0_30px_60px_-30px_rgba(0,0,0,0.9)] md:p-7"
      style={{
        backgroundColor: '#1b212a',
        backgroundImage:
          'repeating-linear-gradient(90deg, rgb(214 196 168 / 0.06) 0 1px, transparent 1px 26px), repeating-linear-gradient(180deg, rgb(214 196 168 / 0.06) 0 1px, transparent 1px 26px)',
      }}
    >
      <p className="flex items-center gap-2 text-[11px] tracking-[0.2em]" style={{ color: INK }}>
        <span className="rounded-full border px-2 py-px font-serif" style={{ borderColor: `${LAMP}99`, color: LAMP }}>
          No.{String(letter.order).padStart(2, '0')}
        </span>
        {letter.envelopeLabel} · {letter.postmarkLabel}
      </p>
      <h3 className="mt-3 font-serif text-xl leading-snug text-white md:text-2xl">{letter.titleZh}</h3>
      <p lang="ja" className="mt-0.5 font-serif text-sm text-white/50">
        {letter.titleJa}
      </p>
      <p className="mt-4 font-serif text-[14.5px] leading-[1.95] text-white/80">{letter.boySubmission.summaryZh}</p>

      <button
        onClick={() => setPeek((p) => !p)}
        aria-expanded={peek}
        className="mt-5 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition hover:bg-white/5"
        style={{ borderColor: `${LAMP}88`, color: LAMP }}
      >
        <PenLine className="size-4" />
        {peek ? '收起先生の红笔批注' : '偷看先生の红笔批注'}
        <ChevronDown className={`size-4 transition ${peek ? 'rotate-180' : ''}`} />
      </button>
      <AnimatePresence initial={false}>
        {peek && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <ul className="mt-4 space-y-3">
              {letter.senseiCorrection.redPenNotes.map((n, i) => (
                <li key={i} className="text-sm">
                  <span className="redpen-mark font-serif text-white/90" style={{ ['--redpen' as string]: LAMP }}>
                    {n.targetPhrase}
                  </span>
                  <p className="redpen-hand mt-1.5 flex gap-1 text-[14.5px] leading-relaxed" style={{ color: LAMP }}>
                    <CornerDownRight className="mt-1 size-3.5 shrink-0 opacity-70" />
                    {n.commentZh}
                  </p>
                </li>
              ))}
            </ul>
            <p className="mt-4 border-t border-dashed pt-3 font-serif text-[13.5px] leading-relaxed text-white/70" style={{ borderColor: `${LAMP}55` }}>
              <span className="mr-1 text-[11px] tracking-[0.2em]" style={{ color: LAMP }}>
                先生の回信
              </span>
              {letter.senseiCorrection.replySummaryZh}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  )
}

function GuideCard({ stopIndex }: { stopIndex: number }) {
  const stop = nininTourStops[stopIndex]
  const song = nininSongById.get(stop.songId)!
  const inter = stop.intertextId ? nininIntertextById.get(stop.intertextId) : undefined
  const playing = useNininPlaying(song.id)
  const toggle = usePlayerStore((s) => s.toggle)
  return (
    <section className="rounded-sm border border-white/10 bg-white/[0.04] p-5 md:p-7">
      <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: LAMP }}>
        Letter {stopIndex + 1} / {nininTourStops.length} · {stop.kickerZh}
      </p>
      <h2 className="mt-2 font-serif text-2xl leading-snug text-white">{stop.titleZh}</h2>
      <p className="mt-4 text-[15px] leading-[1.9] text-white/80">{stop.narrationZh}</p>
      <button
        type="button"
        onClick={() => (playing ? void toggle() : playNininSong(song.id))}
        className="mt-5 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition hover:bg-white/5"
        style={{ borderColor: `${INK}99`, color: INK }}
      >
        {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
        {playing ? '暂停' : '播放'}
        <span lang="ja" className="font-serif">
          《{song.titleJa}》
        </span>
        <span className="text-white/45">#{String(song.trackNumber).padStart(2, '0')}</span>
      </button>
      {inter && (
        <div className="mt-6 border-t border-white/10 pt-4">
          <p className="flex items-center gap-1.5 text-xs" style={{ color: INK }}>
            <BookOpen className="size-3.5" /> 本站考据
          </p>
          <p className="mt-1.5 font-serif text-[14px] leading-snug text-white/90">{inter.titleZh}</p>
          {inter.literature?.originalQuote && <p className="mt-2 text-[13px] leading-relaxed text-white/60">「{inter.literature.originalQuote}」</p>}
        </div>
      )}
    </section>
  )
}
