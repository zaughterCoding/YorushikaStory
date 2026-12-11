// Part 6 · 拾遗馆 展厅：顶栏 / 手机底栏三视图（黑胶试听 / 联动与出处 / 发行年表）。
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect } from 'react'
import { ExtrasMobileTabBar, EXTRAS_TAB_BAR_H } from '../../components/extras/ExtrasMobileTabBar'
import { ExtrasTopNav } from '../../components/extras/ExtrasTopNav'
import { Footer } from '../../components/layout/Footer'
import { MINI_PLAYER_H, MobileMiniPlayer } from '../../components/player/MobileMiniPlayer'
import { useExtrasStore } from '../../store/useExtrasStore'
import { ExtrasTour, ExtrasTourButton } from '../../components/extras/ExtrasTour'
import { ChronologyView } from './ChronologyView'
import { ListeningView } from './ListeningView'
import { OriginsView } from './OriginsView'

export function ExtrasArc() {
  const view = useExtrasStore((s) => s.view)
  // 离开展厅时收起意象抽屉与导览，避免下次进入时直接弹出
  useEffect(
    () => () => {
      useExtrasStore.getState().setMotifDrawerOpen(false)
      useExtrasStore.getState().endTour()
    },
    [],
  )
  return (
    <div className="flex min-h-full flex-1 flex-col lg:h-full" style={{ '--arc-accent': 'var(--color-accent)' } as React.CSSProperties}>
      <ExtrasTopNav extra={<ExtrasTourButton />} />
      {/* 黑胶试听在桌面端由左右两栏各自滚动（见 ListeningView），main 本身不再滚动 */}
      <main
        className={`mx-auto w-full max-w-[1920px] flex-1 px-4 py-4 lg:min-h-0 lg:px-8 lg:py-6 ${view === 'listening' ? 'lg:flex lg:flex-col lg:overflow-hidden' : 'lg:overflow-y-auto'}`}
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            className={view === 'listening' ? 'lg:flex lg:min-h-0 lg:flex-1 lg:flex-col' : undefined}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            {view === 'listening' && <ListeningView />}
            {view === 'origins' && <OriginsView />}
            {view === 'chronology' && <ChronologyView />}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <ExtrasTour />
      <MobileMiniPlayer />
      <ExtrasMobileTabBar />
      <div aria-hidden className="shrink-0 md:hidden" style={{ height: `calc(${EXTRAS_TAB_BAR_H + MINI_PLAYER_H + 18}px + env(safe-area-inset-bottom))` }} />
    </div>
  )
}
