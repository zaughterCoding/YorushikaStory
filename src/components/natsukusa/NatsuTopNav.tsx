// Part 1 顶栏：Logo / 三个子视图（胶片放映 · 意象萌芽 · 双专胶卷）/ 导览、主题、播放器胶囊。
import type { ReactNode } from 'react'
import { useNatsuStore } from '../../store/useNatsuStore'
import type { NatsuViewId } from '../../types'
import { Logo, ThemeToggle } from '../layout/TopNav'
import { PlayerCapsule } from '../player/PlayerCapsule'
import { SearchButton } from '../search/SearchButton'

export const NATSU_TABS: { id: NatsuViewId; ja: string; zh: string; en: string }[] = [
  { id: 'projector', ja: 'フィルム映写', zh: '胶片放映', en: 'Projector' },
  { id: 'origins', ja: '意象の萌芽', zh: '意象萌芽', en: 'Origins & Echoes' },
  { id: 'rolls', ja: '二本のロール', zh: '双专胶卷', en: 'Roll Catalogue' },
]

export function NatsuTopNav({ extra }: { extra?: ReactNode }) {
  const view = useNatsuStore((s) => s.view)
  const setView = useNatsuStore((s) => s.setView)
  return (
    <header className="relative z-30 border-b border-veil/10 bg-abyss/75 backdrop-blur-xl max-md:sticky max-md:top-0 max-md:pt-[env(safe-area-inset-top)] lg:sticky lg:top-0">
      <div className="mx-auto flex max-w-[1920px] items-center gap-x-4 gap-y-1 px-4 py-2 max-md:h-[52px] max-md:gap-x-2 max-md:py-0 md:max-lg:flex-wrap md:max-lg:pb-0 lg:px-6 xl:px-8">
        <Logo />
        <nav className="mx-auto flex max-md:hidden md:max-lg:order-last md:max-lg:w-full md:max-lg:justify-center" aria-label="Part 1 视图">
          {NATSU_TABS.map((t) => {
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
