// Part 4 顶栏：Logo + 篇章切换胶囊 / 三个子视图 / 主题、播放器胶囊。
import type { ReactNode } from 'react'
import { useGentouStore } from '../../store/useGentouStore'
import type { GentouViewId } from '../../types'
import { Logo, ThemeToggle } from '../layout/TopNav'
import { PlayerCapsule } from '../player/PlayerCapsule'

export const GENTOU_TABS: {
  id: GentouViewId
  ja: string
  zh: string
  en: string
}[] = [
  { id: 'gallery', ja: '画廊を歩く', zh: '画廊漫游', en: 'Gallery' },
  { id: 'library', ja: '文学の書架', zh: '文学书架', en: 'Library' },
  { id: 'catalogue', ja: '画集図録', zh: '画集图鉴', en: 'Catalogue' },
]

export function GentouTopNav({ extra }: { extra?: ReactNode }) {
  const view = useGentouStore((s) => s.view)
  const setView = useGentouStore((s) => s.setView)
  return (
    <header className="relative z-30 border-b border-veil/10 bg-abyss/75 backdrop-blur-xl max-md:sticky max-md:top-0 max-md:pt-[env(safe-area-inset-top)] lg:sticky lg:top-0">
      <div className="mx-auto flex max-w-[1920px] items-center gap-x-4 gap-y-2 px-4 py-2 max-md:h-[52px] max-md:gap-x-2 max-md:py-0 lg:px-6 xl:px-8">
        <Logo />
        <nav className="mx-auto flex max-md:hidden" aria-label="Part 4 视图">
          {GENTOU_TABS.map((t) => {
            const active = t.id === view
            return (
              <button
                key={t.id}
                onClick={() => setView(t.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative shrink-0 px-3 py-2 text-center transition-colors lg:px-5 lg:py-3 ${active ? 'bg-veil/[0.06] text-foam' : 'text-foam/70 hover:text-foam'}`}
              >
                <span className="block font-serif text-[15px] font-semibold tracking-wider lg:text-base xl:text-lg">{t.zh}</span>
                <span className="block whitespace-nowrap text-[11px] text-mist xl:text-xs">
                  <span lang="ja">{t.ja}</span>
                  <span className="max-xl:hidden"> · {t.en}</span>
                </span>
                {active && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[var(--arc-accent)] shadow-[0_0_12px_var(--arc-accent)]" />}
              </button>
            )
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          {extra}
          <ThemeToggle />
          <div className="max-md:hidden">
            <PlayerCapsule />
          </div>
        </div>
      </div>
    </header>
  )
}
