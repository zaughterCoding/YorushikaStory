// Part 3 顶栏：Logo + 篇章切换胶囊 / 三个子视图 / 故事导览、主题、播放器胶囊。
import { usePlagiarismStore } from '../../store/usePlagiarismStore'
import type { PlagiarismViewId } from '../../types'
import { Logo, ThemeToggle } from '../layout/TopNav'
import { PlayerCapsule } from '../player/PlayerCapsule'
import { SearchButton } from '../search/SearchButton'
import type { ReactNode } from 'react'

export const PLAG_TABS: { id: PlagiarismViewId; ja: string; zh: string; en: string; icon: string }[] = [
  { id: 'tape', ja: 'テープと記録', zh: '磁带与档案', en: 'Tape & Archive', icon: '📼' },
  { id: 'sources', ja: '盗作の出典', zh: '盗作与溯源', en: 'Sources', icon: '🔍' },
  { id: 'tracks', ja: '曲目一覧', zh: '曲目陈列', en: 'Tracklist', icon: '🎞' },
]

export function PlagTopNav({ extra }: { extra?: ReactNode }) {
  const view = usePlagiarismStore((s) => s.view)
  const setView = usePlagiarismStore((s) => s.setView)
  const side = usePlagiarismStore((s) => s.side)
  return (
    <header className="relative z-30 border-b border-veil/10 bg-abyss/75 backdrop-blur-xl max-md:sticky max-md:top-0 max-md:pt-[env(safe-area-inset-top)] lg:sticky lg:top-0">
      <div className="mx-auto flex max-w-[1920px] items-center gap-x-4 gap-y-2 px-4 py-2 max-md:h-[52px] max-md:gap-x-2 max-md:py-0 lg:px-6 xl:px-8">
        <Logo />
        <nav className="mx-auto flex max-md:hidden" aria-label="Part 3 视图">
          {PLAG_TABS.map((t) => {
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
                {active && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-0.5"
                    style={{ background: side === 'A' ? 'var(--color-side-a)' : 'var(--color-side-b)', boxShadow: `0 0 12px ${side === 'A' ? 'var(--color-side-a)' : 'var(--color-side-b)'}` }}
                  />
                )}
              </button>
            )
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2 max-md:gap-1.5 md:ml-0">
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
