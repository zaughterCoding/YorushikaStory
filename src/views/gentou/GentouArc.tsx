// Part 4 · 幻燈画廊 展厅：顶栏三视图（画廊漫游 / 文学书架 / 画集图鉴）。
// 「文学书架」「画集图鉴」在 Phase 3 中替换临时曲目清单。
import { AnimatePresence, motion } from 'framer-motion'
import { Play } from 'lucide-react'
import { GentouTopNav } from '../../components/gentou/GentouTopNav'
import { Footer } from '../../components/layout/Footer'
import { MINI_PLAYER_H, MobileMiniPlayer } from '../../components/player/MobileMiniPlayer'
import { GENTOU_CHAPTER_LABEL, gentouSongsByChapter } from '../../data'
import { playGentouSong, useGentouActiveSongId, useGentouStore } from '../../store/useGentouStore'
import type { GentouChapter } from '../../types'
import { GalleryView } from './GalleryView'

export function GentouArc() {
  const view = useGentouStore((s) => s.view)
  return (
    <div className="flex min-h-full flex-1 flex-col lg:h-full" style={{ '--arc-accent': 'var(--color-amy)' } as React.CSSProperties}>
      <GentouTopNav />
      <main className="mx-auto w-full max-w-[1920px] flex-1 px-4 py-4 lg:min-h-0 lg:overflow-y-auto lg:px-8 lg:py-6">
        <AnimatePresence mode="wait">
          <motion.div key={view} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            {view === 'gallery' ? <GalleryView /> : <PlaceholderCatalogue />}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <MobileMiniPlayer withTabBar={false} />
      <div
        aria-hidden
        className="shrink-0 md:hidden"
        style={{
          height: `calc(${MINI_PLAYER_H + 18}px + env(safe-area-inset-bottom))`,
        }}
      />
    </div>
  )
}

/** Phase 1 临时陈列：按章列出 25 曲，验证聚焦与全局播放器联动 */
function PlaceholderCatalogue() {
  const activeId = useGentouActiveSongId()
  const focusSong = useGentouStore((s) => s.focusSong)
  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <p className="text-sm text-mist">展厅布展中 · 以下为画集曲目清单</p>
      {(['summer-portrait', 'dancing-animals'] as GentouChapter[]).map((c) => (
        <section key={c}>
          <h2 className="mb-3 font-serif text-lg text-foam">
            第 {GENTOU_CHAPTER_LABEL[c].no} 章 · <span lang="ja">{GENTOU_CHAPTER_LABEL[c].ja}</span>
          </h2>
          <ul className="divide-y divide-veil/10 border-y border-veil/10">
            {gentouSongsByChapter(c).map((s) => (
              <li key={s.id} className={`flex items-center gap-3 px-2 py-2 ${s.id === activeId ? 'bg-veil/[0.06]' : ''}`}>
                <span className="w-6 font-mono text-xs text-mist">{String(s.trackNumber).padStart(2, '0')}</span>
                <span className="flex h-4 w-10 shrink-0 overflow-hidden rounded-sm">
                  {s.palette.map((p) => (
                    <span key={p} className="flex-1" style={{ background: p }} />
                  ))}
                </span>
                <button type="button" onClick={() => focusSong(s.id)} className="min-w-0 flex-1 truncate text-left">
                  <span lang="ja" className="font-serif text-foam">
                    {s.titleJa}
                  </span>
                  <span className="ml-2 text-xs text-mist">{s.titleZh}</span>
                </button>
                <button
                  type="button"
                  aria-label={`播放 ${s.titleJa}`}
                  onClick={() => playGentouSong(s.id)}
                  className="rounded-full p-1.5 text-mist hover:text-foam"
                >
                  <Play className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
