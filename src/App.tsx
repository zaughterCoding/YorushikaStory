import { AnimatePresence, motion } from 'framer-motion'
import { useShallow } from 'zustand/react/shallow'
import { AmbientBackdrop } from './components/AmbientBackdrop'
import { Footer } from './components/layout/Footer'
import { TopNav } from './components/layout/TopNav'
import { selectActiveMotifIds, selectEffectivePerspective, useArchiveStore } from './store/useArchiveStore'
import { LettersView } from './views/LettersView'
import { PlaceholderView } from './views/PlaceholderView'

export default function App() {
  const view = useArchiveStore((s) => s.view)
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const activeMotifIds = useArchiveStore(useShallow(selectActiveMotifIds))
  const perspective = useArchiveStore(selectEffectivePerspective)

  return (
    <div className="flex min-h-full flex-col lg:h-full">
      <AmbientBackdrop activeSongId={activeSongId} activeMotifIds={activeMotifIds} perspective={perspective} />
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
            {view === 'intertext' && <PlaceholderView title="文学の交点 · Literary Intertextuality" note="Phase 4：互文全景视图" />}
            {view === 'pilgrimage' && <PlaceholderView title="聖地巡礼 · Pilgrimage Map" note="Phase 4：圣地巡礼视图" />}
            {view === 'archive' && <PlaceholderView title="考証図鑑 · Archive" note="Phase 4：考据图鉴视图" />}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
    </div>
  )
}
