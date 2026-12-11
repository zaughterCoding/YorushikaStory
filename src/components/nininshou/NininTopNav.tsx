// Part 5 顶栏：Logo / 三个子视图（书简与原稿 · 引用与互文 · 全曲目目录）/ 主题、播放器胶囊。
import type { ReactNode } from 'react'
import { useNininStore } from '../../store/useNininStore'
import type { NininViewId } from '../../types'
import { Logo, ThemeToggle } from '../layout/TopNav'
import { PlayerCapsule } from '../player/PlayerCapsule'
import { SearchButton } from '../search/SearchButton'

export const NININ_TABS: { id: NininViewId; ja: string; zh: string; en: string }[] = [
  { id: 'letters', ja: '書簡と原稿', zh: '书简与原稿', en: 'Letters' },
  { id: 'quotes', ja: '引用と反響', zh: '引用与互文', en: 'Quotations' },
  { id: 'tracks', ja: '全曲目録', zh: '全曲目目录', en: 'Tracks' },
]

export function NininTopNav({ extra }: { extra?: ReactNode }) {
  const view = useNininStore((s) => s.view)
  const setView = useNininStore((s) => s.setView)
  return (
    <header className="relative z-30 border-b border-veil/10 bg-abyss/75 backdrop-blur-xl max-md:sticky max-md:top-0 max-md:pt-[env(safe-area-inset-top)] lg:sticky lg:top-0">
      {/* 平板（md–lg）：三视图导航换到第二行，避免与主题 / 播放器胶囊挤在一行 */}
      <div className="mx-auto flex max-w-[1920px] items-center gap-x-4 gap-y-1 px-4 py-2 max-md:h-[52px] max-md:gap-x-2 max-md:py-0 md:max-lg:flex-wrap md:max-lg:pb-0 lg:px-6 xl:px-8">
        <Logo />
        <nav className="mx-auto flex max-md:hidden md:max-lg:order-last md:max-lg:w-full md:max-lg:justify-center" aria-label="Part 5 视图">
          {NININ_TABS.map((t) => {
            const active = t.id === view
            return (
              <button
                key={t.id}
                onClick={() => setView(t.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative shrink-0 px-2 py-2 text-center transition-colors lg:px-5 lg:py-3 ${active ? 'bg-veil/[0.06] text-foam' : 'text-foam/70 hover:text-foam'}`}
              >
                <span className="block whitespace-nowrap font-serif text-sm font-semibold tracking-wide lg:text-base lg:tracking-wider xl:text-lg">{t.zh}</span>
                <span className="block whitespace-nowrap text-[11px] text-mist max-lg:hidden xl:text-xs">
                  <span lang="ja">{t.ja}</span>
                  <span className="max-xl:hidden"> · {t.en}</span>
                </span>
                {active && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[var(--arc-accent)] shadow-[0_0_12px_var(--arc-accent)]" />}
              </button>
            )
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2 max-md:gap-1.5 lg:ml-0">
          {extra}
          <SearchButton />
          <ThemeToggle />
          <div className="max-md:hidden">
            <PlayerCapsule />
          </div>
        </div>
      </div>
    </header>
  )
}
