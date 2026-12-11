// Part 1 · 夏草与败犬 展厅：顶栏 / 手机底栏三视图（胶片放映 / 意象萌芽 / 双专胶卷）。
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect } from 'react'
import { Footer } from '../../components/layout/Footer'
import { NatsuMobileTabBar, NATSU_TAB_BAR_H } from '../../components/natsukusa/NatsuMobileTabBar'
import { FilmLightbox } from '../../components/natsukusa/FilmLightbox'
import { NatsuTopNav } from '../../components/natsukusa/NatsuTopNav'
import { NatsuTour, NatsuTourButton } from '../../components/natsukusa/NatsuTour'
import { MINI_PLAYER_H, MobileMiniPlayer } from '../../components/player/MobileMiniPlayer'
import { useNatsuStore } from '../../store/useNatsuStore'
import { OriginsView } from './OriginsView'
import { ProjectorView } from './ProjectorView'
import { RollsView } from './RollsView'

export function NatsuArc() {
  const view = useNatsuStore((s) => s.view)
  // 离开展厅时收起导览，避免下次进入时直接弹出
  useEffect(
    () => () => {
      useNatsuStore.getState().endTour()
      useNatsuStore.getState().closeLightbox()
    },
    [],
  )
  return (
    <div className="flex min-h-full flex-1 flex-col lg:h-full" style={{ '--arc-accent': 'var(--color-accent)' } as React.CSSProperties}>
      <NatsuTopNav extra={<NatsuTourButton />} />
      <main className="mx-auto w-full max-w-[1920px] flex-1 px-4 py-4 lg:min-h-0 lg:overflow-y-auto lg:px-8 lg:py-6">
        <AnimatePresence mode="wait">
          <motion.div key={view} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            {view === 'projector' && <ProjectorView />}
            {view === 'origins' && <OriginsView />}
            {view === 'rolls' && <RollsView />}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <NatsuTour />
      <FilmLightbox />
      <MobileMiniPlayer />
      <NatsuMobileTabBar />
      <div aria-hidden className="shrink-0 md:hidden" style={{ height: `calc(${NATSU_TAB_BAR_H + MINI_PLAYER_H + 18}px + env(safe-area-inset-bottom))` }} />
    </div>
  )
}
