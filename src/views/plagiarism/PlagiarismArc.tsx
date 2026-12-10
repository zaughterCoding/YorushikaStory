// Part 3 · 盗作与创作 展厅：顶栏三视图（磁带与档案 / 盗作与溯源 / 曲目陈列）。
import { AnimatePresence, motion } from 'framer-motion'
import { Footer } from '../../components/layout/Footer'
import { PlagTopNav } from '../../components/plagiarism/PlagTopNav'
import { MINI_PLAYER_H, MobileMiniPlayer } from '../../components/player/MobileMiniPlayer'
import { usePlagiarismStore } from '../../store/usePlagiarismStore'
import { TapeArchiveView } from './TapeArchiveView'

export function PlagiarismArc() {
  const view = usePlagiarismStore((s) => s.view)
  return (
    <>
      <PlagTopNav />
      <main className="mx-auto w-full max-w-[1920px] flex-1 px-4 py-4 lg:min-h-0 lg:px-8 lg:py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            className="lg:h-full"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
          >
            {view === 'tape' && <TapeArchiveView />}
            {view !== 'tape' && <p className="py-20 text-center text-sm text-mist">该子视图将在 Phase 3 落地。</p>}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <MobileMiniPlayer withTabBar={false} />
      <div aria-hidden className="shrink-0 md:hidden" style={{ height: `calc(${MINI_PLAYER_H + 18}px + env(safe-area-inset-bottom))` }} />
    </>
  )
}
