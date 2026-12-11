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
import { GlobalSearchModal } from './components/search/GlobalSearchModal'
import { ExhibitionTicketModal } from './components/passport/ExhibitionTicketModal'
import { usePassportStore } from './store/usePassportStore'
import { TourView } from './components/tour/TourView'
import { useGlobalShortcuts } from './hooks/useGlobalShortcuts'
import { WelcomeOverlay } from './components/tour/WelcomeOverlay'
import { arcById, DEFAULT_ARC_ID } from './config/arcs'
import { ArcPreviewOverlay } from './components/home/ArcPreviewOverlay'
import { useTheme } from './theme'
import { selectActiveMotifIds, selectEffectivePerspective, useArchiveStore } from './store/useArchiveStore'
import { canonicalHash, parseHash, selectArcId, useRouteStore } from './store/useRouteStore'
import { usePlagiarismStore } from './store/usePlagiarismStore'
import { useGentouStore } from './store/useGentouStore'
import { useNininStore } from './store/useNininStore'
import { useNatsuStore } from './store/useNatsuStore'
import { EXTRAS_DEFAULT_SONG_ID, useExtrasStore } from './store/useExtrasStore'
import { usePlayerStore } from './store/usePlayerStore'
import { extraSongById, gentouSongById, gentouSongs, letterById, natsuSongById, natsuSongs, nininLetterById, plagChapterById, songArcId } from './data'
import { useTourStore } from './store/useTourStore'
import { ArchiveView } from './views/ArchiveView'
import { HomeView } from './views/HomeView'
import { IntertextView } from './views/IntertextView'
import { LettersView } from './views/LettersView'
import { PilgrimageView } from './views/PilgrimageView'
import { PlagiarismArc } from './views/plagiarism/PlagiarismArc'
import { GentouArc } from './views/gentou/GentouArc'
import { NininArc } from './views/nininshou/NininArc'
import { NatsuArc } from './views/natsukusa/NatsuArc'
import { ExtrasArc } from './views/extras/ExtrasArc'

/** 把 hash 应用到路由 / 视图状态；非规范 hash（旧链接、未知路径）就地改写，不新增历史记录 */
function applyHash() {
  const { route, view, plagView, gentouView, nininView, natsuView, extrasView, previewArcId } = parseHash(window.location.hash)
  useRouteStore.setState({ route, previewArcId: previewArcId ?? null })
  if (view) useArchiveStore.setState({ view })
  if (plagView) usePlagiarismStore.setState({ view: plagView })
  if (gentouView) useGentouStore.setState({ view: gentouView })
  if (nininView) useNininStore.setState({ view: nininView })
  if (natsuView) useNatsuStore.setState({ view: natsuView })
  if (extrasView) useExtrasStore.setState({ view: extrasView })
  const canonical = canonicalHash(route, {
    view: useArchiveStore.getState().view,
    plagView: usePlagiarismStore.getState().view,
    gentouView: useGentouStore.getState().view,
    nininView: useNininStore.getState().view,
    natsuView: useNatsuStore.getState().view,
    extrasView: useExtrasStore.getState().view,
  })
  if (window.location.hash !== canonical) window.history.replaceState(null, '', canonical)
}

// 首屏直接按 hash 初始化（在首次渲染之前），避免先渲染大厅再跳转
applyHash()

/** 路由 ↔ URL hash 同步：前进后退、旧链接重定向、分享链接 */
function useHashRoute() {
  const route = useRouteStore((s) => s.route)
  const view = useArchiveStore((s) => s.view)
  const plagView = usePlagiarismStore((s) => s.view)
  const gentouView = useGentouStore((s) => s.view)
  const nininView = useNininStore((s) => s.view)
  const natsuView = useNatsuStore((s) => s.view)
  const extrasView = useExtrasStore((s) => s.view)
  useEffect(() => {
    window.addEventListener('hashchange', applyHash)
    return () => window.removeEventListener('hashchange', applyHash)
  }, [])
  useEffect(() => {
    const next = canonicalHash(route, { view, plagView, gentouView, nininView, natsuView, extrasView })
    if (window.location.hash !== next) window.history.pushState(null, '', next)
  }, [route, view, plagView, gentouView, nininView, natsuView, extrasView])
}

/**
 * 篇章切换时的附带行为：进入 Part 2 首次弹序章；回大厅收起导览、滚回顶部；
 * <html data-arc> 切换篇章专属主题令牌；
 * 「当前曲目」对齐到新篇章——但只在没有播放时对齐，正在播放的曲目跨展厅继续播放，不被打断。
 */
function useArcLifecycle() {
  const arcId = useRouteStore(selectArcId)
  useEffect(() => {
    window.scrollTo({ top: 0 })
    const root = document.documentElement
    if (arcId) {
      root.dataset.arc = arcId
      usePassportStore.getState().recordArcVisit(arcId)
    } else delete root.dataset.arc
    if (arcId === DEFAULT_ARC_ID) useTourStore.getState().autoWelcome()
    else useTourStore.getState().leave()

    if (!arcId || usePlayerStore.getState().playing) return
    const archive = useArchiveStore.getState()
    if (songArcId(archive.activeSongId) === arcId) return
    if (arcId === DEFAULT_ARC_ID) {
      const letter = letterById.get(archive.activeLetterId)
      useArchiveStore.setState({ activeSongId: letter?.relatedSongIds[0] ?? null })
    } else if (arcId === 'plagiarism') {
      const chapter = plagChapterById.get(usePlagiarismStore.getState().activeChapterId)
      useArchiveStore.setState({ activeSongId: chapter?.relatedSongIds[0] ?? null })
    } else if (arcId === 'gentou') {
      useArchiveStore.setState({ activeSongId: gentouSongs[0].id })
    } else if (arcId === 'nininshou') {
      const letter = nininLetterById.get(useNininStore.getState().activeLetterId)
      useArchiveStore.setState({ activeSongId: letter?.relatedSongIds[0] ?? null })
    } else if (arcId === 'natsukusa') {
      useArchiveStore.setState({ activeSongId: natsuSongs[0].id })
    } else if (arcId === 'extras') {
      useArchiveStore.setState({ activeSongId: EXTRAS_DEFAULT_SONG_ID })
    }
  }, [arcId])
}

export default function App() {
  const arcId = useRouteStore(selectArcId)
  useHashRoute()
  useArcLifecycle()
  usePlayerFollow()
  useGlobalShortcuts()

  return (
    <div className="flex min-h-full flex-col max-md:min-h-dvh max-md:overflow-x-clip lg:h-full">
      <Backdrop inArc={!!arcId} />
      {/* 全局层：播放器（跨大厅 / 篇章持续播放）、实景大图与全馆检索（⌘K / Ctrl+K） */}
      <PlayerPopover />
      <PhotoLightbox />
      <GlobalSearchModal />
      <ExhibitionTicketModal />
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
        ) : arcId === 'gentou' ? (
          <motion.div
            key="arc-gentou"
            className="flex min-h-full flex-1 flex-col max-md:min-h-dvh lg:h-full"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <GentouArc />
          </motion.div>
        ) : arcId === 'nininshou' ? (
          <motion.div
            key="arc-nininshou"
            className="flex min-h-full flex-1 flex-col max-md:min-h-dvh lg:h-full"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <NininArc />
          </motion.div>
        ) : arcId === 'natsukusa' ? (
          <motion.div
            key="arc-natsukusa"
            className="flex min-h-full flex-1 flex-col max-md:min-h-dvh lg:h-full"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <NatsuArc />
          </motion.div>
        ) : arcId === 'extras' ? (
          <motion.div
            key="arc-extras"
            className="flex min-h-full flex-1 flex-col max-md:min-h-dvh lg:h-full"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <ExtrasArc />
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
/** Part 3 氛围：随卡带面切换为暖棕暗红（A 面）或琥珀光晕（B 面）；卡带转动时更亮 */
const TAPE_MOOD: Record<'light' | 'dark', Record<'A' | 'B', [string, string, string, string]>> = {
  light: { A: ['#c97a6c', '#e3c3a4', '#d9a6a0', '#efe2c8'], B: ['#c9a46e', '#ead6b0', '#a9c2b2', '#efe2c8'] },
  dark: { A: ['#d1524a', '#4a1f22', '#4a3520', '#2e2224'], B: ['#d4a36a', '#4a3520', '#26372f', '#2e2224'] },
}

function Backdrop({ inArc }: { inArc: boolean }) {
  const arcId = useRouteStore(selectArcId)
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const activeMotifIds = useArchiveStore(useShallow(selectActiveMotifIds))
  const perspective = useArchiveStore(selectEffectivePerspective)
  const hallArcId = useRouteStore((s) => s.previewArcId ?? s.ambientArcId)
  const side = usePlagiarismStore((s) => s.side)
  const rolling = usePlayerStore((s) => s.playing && songArcId(s.loadedSongId) === 'plagiarism')
  const extrasSpinning = usePlayerStore((s) => s.playing && songArcId(s.loadedSongId) === 'extras')
  const theme = useTheme()
  const redPen = useNininStore((s) => s.redPen)
  if (arcId === 'natsukusa') {
    // Part 1：反转片的天光染上当前帧的 filmTone（底色 + 主色），再掺一缕所属胶卷的晴空青 / 夕阳橘
    const song = natsuSongById.get(activeSongId ?? '') ?? natsuSongs[0]
    const [base, main] = song.filmTone
    const roll = song.roll === 'roll-01' ? (theme === 'light' ? '#1e88b5' : '#58c4e8') : theme === 'light' ? '#d96b38' : '#f09458'
    return (
      <AmbientBackdrop
        activeSongId={activeSongId}
        activeMotifIds={[]}
        perspective="amy"
        tone="film"
        mood={{ colors: [main, roll, base, main], intensity: theme === 'light' ? 1.25 : 1.35, transition: 1.6 }}
      />
    )
  }
  if (arcId === 'nininshou') {
    // Part 5：稿纸青 × 微弱朱红；开启先生の红笔批注时，光晕染上一层朱红呼吸
    const [ink, red] = theme === 'light' ? ['#8fb3a6', '#c83e37'] : ['#3d6b5e', '#e86a63']
    const colors: [string, string, string, string] =
      theme === 'light' ? [ink, '#e9dfc8', redPen ? red : '#d7cdb8', '#c9d8d2'] : [ink, '#2a3340', redPen ? red : '#3a2a2c', '#22303a']
    return (
      <AmbientBackdrop
        activeSongId={activeSongId}
        activeMotifIds={[]}
        perspective="amy"
        tone="manuscript"
        breath={redPen ? red : null}
        mood={{ colors, intensity: (theme === 'light' ? 1.05 : 1.2) * (redPen ? 1.15 : 1), transition: 1.4 }}
      />
    )
  }
  if (arcId === 'extras') {
    // Part 6：唱片行的光晕漫反射当前单曲封套的 sleevePalette；落针播放时更亮一些
    const song = extraSongById.get(activeSongId ?? '') ?? extraSongById.get(EXTRAS_DEFAULT_SONG_ID)!
    const [base, main, dot] = song.sleevePalette
    return (
      <AmbientBackdrop
        activeSongId={activeSongId}
        activeMotifIds={[]}
        perspective="amy"
        tone="vinyl"
        mood={{ colors: [main, dot, base, main], intensity: (theme === 'light' ? 1.1 : 1.3) * (extrasSpinning ? 1.15 : 1), transition: 1.4 }}
      />
    )
  }
  if (arcId === 'plagiarism')
    return (
      <AmbientBackdrop
        activeSongId={activeSongId}
        activeMotifIds={[]}
        perspective="amy"
        tone="tape"
        mood={{ colors: TAPE_MOOD[theme][side], intensity: (theme === 'light' ? 1.35 : 1.25) * (rolling ? 1.15 : 1), transition: 1.6 }}
      />
    )
  if (arcId === 'gentou') {
    // Part 4：幻灯机光束漫反射在展厅墙面——光晕染上当前画作的 palette
    const [c0, c1, c2] = (gentouSongById.get(activeSongId ?? '') ?? gentouSongs[0]).palette
    return (
      <AmbientBackdrop
        activeSongId={activeSongId}
        activeMotifIds={[]}
        perspective="amy"
        tone="gallery"
        mood={{ colors: [c1, c2, c0, c2], intensity: theme === 'light' ? 1.1 : 1.3, transition: 1.4 }}
      />
    )
  }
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
