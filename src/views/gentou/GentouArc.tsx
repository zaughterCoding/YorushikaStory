// Part 4 · 幻燈画廊 展厅：顶栏 / 手机底栏三视图（画廊漫游 / 文学书架 / 画集图鉴）+ 6 站策展人导览。
import { AnimatePresence, motion } from 'framer-motion'
import { GentouMobileTabBar, GENTOU_TAB_BAR_H } from '../../components/gentou/GentouMobileTabBar'
import { GentouTopNav } from '../../components/gentou/GentouTopNav'
import { GentouTour, GentouTourButton } from '../../components/gentou/GentouTour'
import { Footer } from '../../components/layout/Footer'
import { MINI_PLAYER_H, MobileMiniPlayer } from '../../components/player/MobileMiniPlayer'
import { useGentouStore } from '../../store/useGentouStore'
import { CatalogueView } from './CatalogueView'
import { GalleryView } from './GalleryView'
import { LibraryView } from './LibraryView'

export function GentouArc() {
  const view = useGentouStore((s) => s.view)
  return (
    <div className="flex min-h-full flex-1 flex-col lg:h-full" style={{ '--arc-accent': 'var(--color-accent)' } as React.CSSProperties}>
      <GentouTopNav extra={<GentouTourButton />} />
      <main className="mx-auto w-full max-w-[1920px] flex-1 px-4 py-4 lg:min-h-0 lg:overflow-y-auto lg:px-8 lg:py-6">
        <AnimatePresence mode="wait">
          <motion.div key={view} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            {view === 'gallery' && <GalleryView />}
            {view === 'library' && <LibraryView />}
            {view === 'catalogue' && <CatalogueView />}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <GentouTour />
      {/* 手机端：吸底迷你播放条 + 底部导航，以及为它们留出的底部空白 */}
      <MobileMiniPlayer />
      <GentouMobileTabBar />
      <div aria-hidden className="shrink-0 md:hidden" style={{ height: `calc(${GENTOU_TAB_BAR_H + MINI_PLAYER_H + 18}px + env(safe-area-inset-bottom))` }} />
    </div>
  )
}
