// Part 6 顶栏：Logo / 三个子视图（黑胶试听 · 联动与出处 · 发行年表）/ 导览、主题、播放器胶囊。
import type { ReactNode } from 'react'
import { useExtrasStore } from '../../store/useExtrasStore'
import type { ExtrasViewId } from '../../types'
import { Logo, ThemeToggle } from '../layout/TopNav'
import { PlayerCapsule } from '../player/PlayerCapsule'
import { SearchButton } from '../search/SearchButton'

export const EXTRAS_TABS: { id: ExtrasViewId; ja: string; zh: string; en: string }[] = [
  { id: 'listening', ja: 'レコード試聴', zh: '黑胶试听', en: 'Listening Booth' },
  { id: 'origins', ja: 'タイアップと出典', zh: '联动与出处', en: 'Tie-ins & Origins' },
  { id: 'chronology', ja: 'リリース年表', zh: '发行年表', en: 'Chronological Index' },
]

export function ExtrasTopNav({ extra }: { extra?: ReactNode }) {
  const view = useExtrasStore((s) => s.view)
  const setView = useExtrasStore((s) => s.setView)
  return (
    <header className="relative z-30 border-b border-veil/10 bg-abyss/75 backdrop-blur-xl max-md:sticky max-md:top-0 max-md:pt-[env(safe-area-inset-top)] lg:sticky lg:top-0">
      <div className="mx-auto flex max-w-[1920px] items-center gap-x-4 gap-y-1 px-4 py-2 max-md:h-[52px] max-md:gap-x-2 max-md:py-0 md:max-lg:flex-wrap md:max-lg:pb-0 lg:px-6 xl:px-8">
        <Logo />
        <nav className="mx-auto flex max-md:hidden md:max-lg:order-last md:max-lg:w-full md:max-lg:justify-center" aria-label="Part 6 视图">
          {EXTRAS_TABS.map((t) => {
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
