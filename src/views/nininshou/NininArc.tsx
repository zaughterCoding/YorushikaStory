// Part 5 · 二人称 展厅：顶栏 / 手机底栏三视图（书简与原稿 / 引用与互文 / 全曲目目录）。
import { AnimatePresence, motion } from 'framer-motion'
import { useEffect } from 'react'
import { Footer } from '../../components/layout/Footer'
import { NininMobileTabBar, NININ_TAB_BAR_H } from '../../components/nininshou/NininMobileTabBar'
import { NininTopNav, NININ_TABS } from '../../components/nininshou/NininTopNav'
import { MINI_PLAYER_H, MobileMiniPlayer } from '../../components/player/MobileMiniPlayer'
import { useNininStore } from '../../store/useNininStore'
import { LettersView } from './LettersView'

/** 快捷键 R：切换先生の红笔批注（输入框内、带修饰键时不响应） */
function useRedPenShortcut() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'r' && e.key !== 'R') return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      useNininStore.getState().toggleRedPen()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

export function NininArc() {
  const view = useNininStore((s) => s.view)
  useRedPenShortcut()
  return (
    <div className="flex min-h-full flex-1 flex-col lg:h-full" style={{ '--arc-accent': 'var(--color-accent)' } as React.CSSProperties}>
      <NininTopNav />
      <main className="mx-auto w-full max-w-[1920px] flex-1 px-4 py-4 lg:min-h-0 lg:overflow-y-auto lg:px-8 lg:py-6">
        <AnimatePresence mode="wait">
          <motion.div key={view} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            {view === 'letters' ? <LettersView /> : <PendingView />}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <MobileMiniPlayer />
      <NininMobileTabBar />
      <div aria-hidden className="shrink-0 md:hidden" style={{ height: `calc(${NININ_TAB_BAR_H + MINI_PLAYER_H + 18}px + env(safe-area-inset-bottom))` }} />
    </div>
  )
}

/** Phase 3 前的占位：引用与互文 / 全曲目目录 */
function PendingView() {
  const view = useNininStore((s) => s.view)
  const setView = useNininStore((s) => s.setView)
  const tab = NININ_TABS.find((t) => t.id === view)!
  return (
    <section className="glass-panel mx-auto max-w-xl p-8 text-center">
      <h1 className="font-serif text-2xl font-semibold text-foam">{tab.zh}</h1>
      <p className="mt-2 text-sm text-mist">这一间书斋还在整理稿纸，即将开放。</p>
      <button onClick={() => setView('letters')} className="mt-5 rounded-full border border-veil/15 px-4 py-1.5 text-sm text-foam/85 hover:border-accent/60">
        先去「书简与原稿」拆信
      </button>
    </section>
  )
}
