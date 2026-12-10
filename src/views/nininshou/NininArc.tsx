// Part 5 · 二人称 展厅：顶栏 / 手机底栏三视图（书简与原稿 / 引用与互文 / 全曲目目录）。
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect } from 'react'
import { Footer } from '../../components/layout/Footer'
import { NininMobileTabBar, NININ_TAB_BAR_H } from '../../components/nininshou/NininMobileTabBar'
import { NininTopNav } from '../../components/nininshou/NininTopNav'
import { NininTour, NininTourButton } from '../../components/nininshou/NininTour'
import { MINI_PLAYER_H, MobileMiniPlayer } from '../../components/player/MobileMiniPlayer'
import { useNininStore } from '../../store/useNininStore'
import { LettersView } from './LettersView'
import { QuotesView } from './QuotesView'
import { TracksView } from './TracksView'

/** 快捷键 R：切换先生の红笔批注（输入框内、带修饰键时不响应） */
function useRedPenShortcut() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'r' && e.key !== 'R') return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      if (useNininStore.getState().tourIndex !== null) return
      useNininStore.getState().toggleRedPen()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

export function NininArc() {
  const view = useNininStore((s) => s.view)
  useRedPenShortcut()
  // 离开展厅时收起导览，避免下次进入时直接弹出
  useEffect(() => () => useNininStore.getState().endTour(), [])
  return (
    <div className="flex min-h-full flex-1 flex-col lg:h-full" style={{ '--arc-accent': 'var(--color-accent)' } as React.CSSProperties}>
      <NininTopNav extra={<NininTourButton />} />
      {/* lg 以上两侧让出胡桃木桌沿（--desk-gutter），内容落在中间的亚麻衬纸上 */}
      <main className="mx-auto w-full max-w-[1920px] flex-1 px-4 py-4 lg:min-h-0 lg:overflow-y-auto lg:px-[calc(var(--desk-gutter)+24px)] lg:py-6">
        <AnimatePresence mode="wait">
          <motion.div key={view} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            {view === 'letters' && <LettersView />}
            {view === 'quotes' && <QuotesView />}
            {view === 'tracks' && <TracksView />}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <NininTour />
      <MobileMiniPlayer />
      <NininMobileTabBar />
      <div aria-hidden className="shrink-0 md:hidden" style={{ height: `calc(${NININ_TAB_BAR_H + MINI_PLAYER_H + 18}px + env(safe-area-inset-bottom))` }} />
    </div>
  )
}

