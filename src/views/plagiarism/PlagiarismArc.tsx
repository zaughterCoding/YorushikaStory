// Part 3 · 盗作与创作 展厅：顶栏 / 手机底栏三视图（磁带与档案 / 盗作与溯源 / 曲目陈列）+ 卡带自白导览。
import { AnimatePresence, motion } from 'framer-motion'
import { Footer } from '../../components/layout/Footer'
import { PlagMobileTabBar, PLAG_TAB_BAR_H } from '../../components/plagiarism/PlagMobileTabBar'
import { PlagTopNav } from '../../components/plagiarism/PlagTopNav'
import { PlagTourCard, TourButton } from '../../components/plagiarism/PlagTour'
import { MINI_PLAYER_H, MobileMiniPlayer } from '../../components/player/MobileMiniPlayer'
import { usePlagiarismStore } from '../../store/usePlagiarismStore'
import { SourcesView } from './SourcesView'
import { TapeArchiveView } from './TapeArchiveView'
import { TracksView } from './TracksView'

export function PlagiarismArc() {
  const view = usePlagiarismStore((s) => s.view)
  return (
    <>
      <PlagTopNav extra={<TourButton />} />
      <main className="mx-auto w-full max-w-[1920px] flex-1 px-4 py-4 lg:min-h-0 lg:px-8 lg:py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            // 桌面 lg 起页面固定高度：长视图在 main 内部滚动（滚动条贴边），避免压住页脚
            className={view === 'tape' ? 'lg:h-full' : 'lg:-mx-8 lg:-my-6 lg:h-[calc(100%+3rem)] lg:overflow-y-auto lg:px-8 lg:py-6'}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
          >
            {view === 'tape' && <TapeArchiveView />}
            {view === 'sources' && <SourcesView />}
            {view === 'tracks' && <TracksView />}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <PlagTourCard />
      {/* 手机端：吸底迷你播放条 + 底部导航，以及为它们留出的底部空白 */}
      <MobileMiniPlayer />
      <PlagMobileTabBar />
      <div aria-hidden className="shrink-0 md:hidden" style={{ height: `calc(${PLAG_TAB_BAR_H + MINI_PLAYER_H + 18}px + env(safe-area-inset-bottom))` }} />
    </>
  )
}
