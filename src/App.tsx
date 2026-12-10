import { AnimatePresence, motion } from 'framer-motion'
import { useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { AmbientBackdrop } from './components/AmbientBackdrop'
import { Footer } from './components/layout/Footer'
import { MobileTabBar, TAB_BAR_H } from './components/layout/MobileTabBar'
import { TopNav } from './components/layout/TopNav'
import { MINI_PLAYER_H, MobileMiniPlayer } from './components/player/MobileMiniPlayer'
import { PlayerPopover } from './components/player/PlayerPopover'
import { usePlayerFollow } from './components/player/usePlayerFollow'
import { PhotoLightbox } from './components/photo/PhotoLightbox'
import { TourView } from './components/tour/TourView'
import { WelcomeOverlay } from './components/tour/WelcomeOverlay'
import { selectActiveMotifIds, selectEffectivePerspective, useArchiveStore } from './store/useArchiveStore'
import { useTourStore } from './store/useTourStore'
import type { ViewId } from './types'
import { ArchiveView } from './views/ArchiveView'
import { IntertextView } from './views/IntertextView'
import { LettersView } from './views/LettersView'
import { PilgrimageView } from './views/PilgrimageView'

const VIEWS: ViewId[] = ['letters', 'intertext', 'pilgrimage', 'archive']
const viewFromHash = (): ViewId | null => {
  const v = window.location.hash.replace(/^#\/?/, '') as ViewId
  return VIEWS.includes(v) ? v : null
}

// 首屏直接按 hash 初始化视图（在首次渲染之前），避免先写回默认视图
const initialView = viewFromHash()
if (initialView) useArchiveStore.setState({ view: initialView })

/** 视图 ↔ URL hash 同步：GitHub Pages 上无需服务端路由即可分享 / 前进后退 */
function useHashView() {
  const view = useArchiveStore((s) => s.view)
  const setView = useArchiveStore((s) => s.setView)
  useEffect(() => {
    const onHash = () => {
      const v = viewFromHash()
      if (v) setView(v)
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [setView])
  useEffect(() => {
    if (viewFromHash() !== view) window.history.pushState(null, '', `#/${view}`)
  }, [view])
}

export default function App() {
  const view = useArchiveStore((s) => s.view)
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const activeMotifIds = useArchiveStore(useShallow(selectActiveMotifIds))
  const perspective = useArchiveStore(selectEffectivePerspective)
  const touring = useTourStore((s) => s.active)
  useHashView()
  usePlayerFollow()

  return (
    <div className="flex min-h-full flex-col max-md:min-h-dvh max-md:overflow-x-clip lg:h-full">
      <AmbientBackdrop activeSongId={activeSongId} activeMotifIds={activeMotifIds} perspective={perspective} />
      <PlayerPopover />
      <WelcomeOverlay />
      <PhotoLightbox />
      {/* 导览模式：全屏地图舞台，卸载工作台（避免同时存在两个地图实例） */}
      <AnimatePresence>{touring && <TourView />}</AnimatePresence>
      {!touring && (
        <>
          <TopNav />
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
                {view === 'letters' && <LettersView />}
                {view === 'intertext' && <IntertextView />}
                {view === 'pilgrimage' && <PilgrimageView />}
                {view === 'archive' && <ArchiveView />}
              </motion.div>
            </AnimatePresence>
          </main>
          <Footer />
          {/* 手机端：吸底迷你播放条 + 底部导航，以及为它们留出的底部空白 */}
          <MobileMiniPlayer />
          <MobileTabBar />
          <div
            aria-hidden
            className="shrink-0 md:hidden"
            style={{ height: `calc(${TAB_BAR_H + MINI_PLAYER_H + 18}px + env(safe-area-inset-bottom))` }}
          />
        </>
      )}
    </div>
  )
}
