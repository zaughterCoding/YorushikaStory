// Part 5 · 二人称 展厅：顶栏 / 手机底栏三视图（书简与原稿 / 引用与互文 / 全曲目目录）。
// Phase 1：路由与数据已接入，展厅内容为布展中的占位；Phase 2/3 替换为原稿纸阅读器与各子视图。
import { AnimatePresence, motion } from 'framer-motion'
import { NininMobileTabBar, NININ_TAB_BAR_H } from '../../components/nininshou/NininMobileTabBar'
import { NininTopNav, NININ_TABS } from '../../components/nininshou/NininTopNav'
import { Footer } from '../../components/layout/Footer'
import { MINI_PLAYER_H, MobileMiniPlayer } from '../../components/player/MobileMiniPlayer'
import { NININ_ACTS, NININ_ACT_LABEL, nininLettersByAct, nininSongs } from '../../data'
import { playNininSong, useNininStore } from '../../store/useNininStore'

export function NininArc() {
  const view = useNininStore((s) => s.view)
  return (
    <div className="flex min-h-full flex-1 flex-col lg:h-full" style={{ '--arc-accent': 'var(--color-accent)' } as React.CSSProperties}>
      <NininTopNav />
      <main className="mx-auto w-full max-w-[1920px] flex-1 px-4 py-4 lg:min-h-0 lg:overflow-y-auto lg:px-8 lg:py-6">
        <AnimatePresence mode="wait">
          <motion.div key={view} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
            <PlaceholderView />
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

/** 布展中占位：按幕次列出书简与曲目，确认数据已接入全局播放器 */
function PlaceholderView() {
  const view = useNininStore((s) => s.view)
  const openLetter = useNininStore((s) => s.openLetter)
  const tab = NININ_TABS.find((t) => t.id === view)!
  return (
    <section className="glass-panel mx-auto max-w-3xl rounded-2xl p-6">
      <h1 className="font-serif text-2xl font-semibold text-foam">{tab.zh}</h1>
      <p className="mt-1 text-sm text-mist">Part 5 · 二人称 展厅布展中：数据与播放器已接入，原稿纸阅读器即将开放。</p>
      {NININ_ACTS.map((act) => (
        <div key={act} className="mt-5">
          <h2 className="font-serif text-sm tracking-wider text-accent">
            第 {NININ_ACT_LABEL[act].no} 幕 · {NININ_ACT_LABEL[act].zh}
          </h2>
          <ul className="mt-2 space-y-1 text-sm text-foam/85">
            {nininLettersByAct(act).map((l) => (
              <li key={l.id}>
                <button className="hover:text-accent" onClick={() => openLetter(l.id)}>
                  {l.envelopeLabel} — {l.titleZh}
                </button>
                <span className="ml-2 text-mist">
                  {l.relatedSongIds.map((id) => {
                    const s = nininSongs.find((x) => x.id === id)!
                    return (
                      <button key={id} className="mr-2 underline-offset-2 hover:underline" onClick={() => playNininSong(id)}>
                        ▶ {s.titleJa}
                      </button>
                    )
                  })}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
