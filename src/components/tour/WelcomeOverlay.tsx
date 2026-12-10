// 序章弹窗：首次进入 Part 2 展厅时出现（localStorage 记录），顶栏「开启导览」可随时重看。
import { AnimatePresence, motion } from 'framer-motion'
import { Compass } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { tourStops } from '../../data/tourStops'
import { useTourStore } from '../../store/useTourStore'

export function WelcomeOverlay() {
  const open = useTourStore((s) => s.welcomeOpen && !s.active)
  const start = useTourStore((s) => s.start)
  const dismiss = useTourStore((s) => s.dismissWelcome)
  const primaryRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    primaryRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, dismiss])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-abyss/45 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          onClick={(e) => e.target === e.currentTarget && dismiss()}
        >
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="welcome-title"
            className="parchment relative w-full max-w-xl px-6 pb-6 pt-7 sm:px-10 sm:pb-9 sm:pt-10"
            initial={{ opacity: 0, y: 16, rotate: -0.6 }}
            animate={{ opacity: 1, y: 0, rotate: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            <p className="text-[11px] uppercase tracking-[0.3em] text-parchment-ink/50">Prologue · 序章</p>
            <h2 id="welcome-title" className="mt-3 font-serif text-[22px] font-semibold leading-snug sm:text-[28px]">
              一只寄往夏天的木箱
            </h2>
            <div className="mt-5 space-y-3 font-serif text-[15px] leading-[1.9] text-parchment-ink/85">
              <p>
                2019 年春，决定放弃音乐的青年艾米独自前往瑞典。一路上他写信、写歌、拍照，最后把这一切装进木箱，寄给了少女艾尔玛。
              </p>
              <p>一年后，艾尔玛循着照片踏上同一条路，写下了自己的日记与回应。</p>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-parchment-ink/55">
              ヨルシカ 的两张专辑《だから僕は音楽を辞めた》与《エルマ》，就是这只木箱里的东西。
            </p>

            <div className="mt-7 flex flex-col gap-2.5 md:flex-row md:items-center">
              <button
                ref={primaryRef}
                onClick={() => start(0)}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-parchment-ink px-5 py-3 md:min-h-0 md:whitespace-nowrap text-sm font-medium text-parchment shadow-md transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-parchment-ink"
              >
                <Compass className="size-4" />
                开启故事导览（推荐 · 约 3 分钟）
              </button>
              <button
                onClick={dismiss}
                className="min-h-11 rounded-xl border border-parchment-ink/10 px-4 py-3 text-sm text-parchment-ink/65 md:min-h-0 md:whitespace-nowrap md:border-0 transition hover:bg-parchment-ink/[0.06] hover:text-parchment-ink"
              >
                跳过，直接自由探索
              </button>
            </div>
            <p className="mt-4 text-[11px] text-parchment-ink/45">
              共 {tourStops.length} 站 · 随时可以从顶栏「开启导览」重新打开这张卡片
            </p>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
