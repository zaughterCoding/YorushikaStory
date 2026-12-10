import { AnimatePresence, motion } from 'framer-motion'
import { useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { AmbientBackdrop } from './components/AmbientBackdrop'
import { Footer } from './components/layout/Footer'
import { MobileTabBar, TAB_BAR_H } from './components/layout/MobileTabBar'
import { TopNav } from './components/layout/TopNav'
import { PhotoLightbox } from './components/photo/PhotoLightbox'
import { MINI_PLAYER_H, MobileMiniPlayer } from './components/player/MobileMiniPlayer'
import { PlayerPopover } from './components/player/PlayerPopover'
import { usePlayerFollow } from './components/player/usePlayerFollow'
import { TourView } from './components/tour/TourView'
import { WelcomeOverlay } from './components/tour/WelcomeOverlay'
import { arcById, DEFAULT_ARC_ID } from './config/arcs'
import { ArcPreviewOverlay } from './components/home/ArcPreviewOverlay'
import { useTheme } from './theme'
import { selectActiveMotifIds, selectEffectivePerspective, useArchiveStore } from './store/useArchiveStore'
import { canonicalHash, parseHash, selectArcId, useRouteStore } from './store/useRouteStore'
import { usePlagiarismStore } from './store/usePlagiarismStore'
import { useTourStore } from './store/useTourStore'
import { ArchiveView } from './views/ArchiveView'
import { HomeView } from './views/HomeView'
import { IntertextView } from './views/IntertextView'
import { LettersView } from './views/LettersView'
import { PilgrimageView } from './views/PilgrimageView'
import { PlagiarismArc } from './views/plagiarism/PlagiarismArc'

/** 把 hash 应用到路由 / 视图状态；非规范 hash（旧链接、未知路径）就地改写，不新增历史记录 */
function applyHash() {
  const { route, view, plagView, previewArcId } = parseHash(window.location.hash)
  useRouteStore.setState({ route, previewArcId: previewArcId ?? null })
  if (view) useArchiveStore.setState({ view })
  if (plagView) usePlagiarismStore.setState({ view: plagView })
  const canonical = canonicalHash(route, { view: useArchiveStore.getState().view, plagView: usePlagiarismStore.getState().view })
  if (window.location.hash !== canonical) window.history.replaceState(null, '', canonical)
}

// 首屏直接按 hash 初始化（在首次渲染之前），避免先渲染大厅再跳转
applyHash()

/** 路由 ↔ URL hash 同步：前进后退、旧链接重定向、分享链接 */
function useHashRoute() {
  const route = useRouteStore((s) => s.route)
  const view = useArchiveStore((s) => s.view)
  const plagView = usePlagiarismStore((s) => s.view)
  useEffect(() => {
    window.addEventListener('hashchange', applyHash)
    return () => window.removeEventListener('hashchange', applyHash)
  }, [])
  useEffect(() => {
    const next = canonicalHash(route, { view, plagView })
    if (window.location.hash !== next) window.history.pushState(null, '', next)
  }, [route, view, plagView])
}

/** 篇章切换时的附带行为：进入 Part 2 首次弹序章；回大厅收起导览、滚回顶部 */
function useArcLifecycle() {
  const arcId = useRouteStore(selectArcId)
  useEffect(() => {
    window.scrollTo({ top: 0 })
    if (arcId === DEFAULT_ARC_ID) useTourStore.getState().autoWelcome()
    else useTourStore.getState().leave()
  }, [arcId])
}

export default function App() {
  const arcId = useRouteStore(selectArcId)
  useHashRoute()
  useArcLifecycle()
  usePlayerFollow()

  return (
    <div className="flex min-h-full flex-col max-md:min-h-dvh max-md:overflow-x-clip lg:h-full">
      <Backdrop inArc={!!arcId} />
      {/* 全局层：播放器（跨大厅 / 篇章持续播放）与实景大图 */}
      <PlayerPopover />
      <PhotoLightbox />
      <AnimatePresence mode="wait">
        {arcId === DEFAULT_ARC_ID ? (
          <motion.div
            key="arc-amy-elma"
            className="flex min-h-full flex-1 flex-col max-md:min-h-dvh lg:h-full"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <AmyElmaArc />
          </motion.div>
        ) : arcId === 'plagiarism' ? (
          <motion.div
            key="arc-plagiarism"
            className="flex min-h-full flex-1 flex-col max-md:min-h-dvh lg:h-full"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <PlagiarismArc />
          </motion.div>
        ) : (
          <motion.div
            key="home"
            className="flex min-h-full flex-1 flex-col max-md:min-h-dvh"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <HomeView />
            <ArcPreviewOverlay />
            <MobileMiniPlayer withTabBar={false} />
            <div aria-hidden className="shrink-0 md:hidden" style={{ height: `calc(${MINI_PLAYER_H + 18}px + env(safe-area-inset-bottom))` }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** 氛围背景：篇章内随叙事焦点联动；大厅随悬停的展厅（或打开的预告）切换为该篇章的专属色调 */
function Backdrop({ inArc }: { inArc: boolean }) {
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const activeMotifIds = useArchiveStore(useShallow(selectActiveMotifIds))
  const perspective = useArchiveStore(selectEffectivePerspective)
  const hallArcId = useRouteStore((s) => s.previewArcId ?? s.ambientArcId)
  const theme = useTheme()
  if (inArc) return <AmbientBackdrop activeSongId={activeSongId} activeMotifIds={activeMotifIds} perspective={perspective} />
  const arc = hallArcId ? arcById.get(hallArcId) : null
  const mood = arc
    ? {
        colors: [theme === 'light' ? arc.accentColorLight : arc.accentColorDark, ...arc.moodGradient[theme]] as [string, string, string, string],
        intensity: theme === 'light' ? 1.5 : 1.35,
        transition: 1.1,
      }
    : null
  return <AmbientBackdrop activeSongId={null} activeMotifIds={[]} perspective="amy" mood={mood} />
}

/** Part 2 · 时空书信：v1.0 全部功能原样挂载 */
function AmyElmaArc() {
  const view = useArchiveStore((s) => s.view)
  const touring = useTourStore((s) => s.active)
  return (
    <>
      <WelcomeOverlay />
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
    </>
  )
}
