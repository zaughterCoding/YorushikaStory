import { Compass, Moon, Sun } from 'lucide-react'
import { useArchiveStore } from '../../store/useArchiveStore'
import { useRouteStore } from '../../store/useRouteStore'
import { useTourStore } from '../../store/useTourStore'
import { useThemeStore } from '../../theme'
import type { ViewId } from '../../types'
import { PlayerCapsule } from '../player/PlayerCapsule'
import { SearchButton } from '../search/SearchButton'
import { ArcSwitcher } from './ArcSwitcher'

const TABS: { id: ViewId; ja: string; en: string }[] = [
  { id: 'letters', ja: '時空の書信', en: 'Time & Letters' },
  { id: 'intertext', ja: '文学の交点', en: 'Literary Intertextuality' },
  { id: 'pilgrimage', ja: '聖地巡礼', en: 'Pilgrimage Map' },
  { id: 'archive', ja: '考証図鑑', en: 'Archive' },
]

export function TopNav() {
  const view = useArchiveStore((s) => s.view)
  const setView = useArchiveStore((s) => s.setView)

  return (
    <header className="relative z-30 border-b max-md:sticky max-md:top-0 max-md:pt-[env(safe-area-inset-top)] lg:sticky lg:top-0 border-veil/10 bg-abyss/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2 max-md:h-[52px] max-md:flex-nowrap max-md:gap-x-2 max-md:py-0 lg:flex-nowrap lg:px-6 xl:px-8 2xl:gap-x-6">
        <Logo />
        <nav className="order-3 -mx-4 max-md:hidden flex w-full overflow-x-auto px-4 [scrollbar-width:none] lg:order-none lg:mx-auto lg:w-auto lg:px-0" aria-label="主视图">
          {TABS.map((t) => {
            const active = t.id === view
            return (
              <button
                key={t.id}
                onClick={() => setView(t.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative shrink-0 px-4 py-2 text-center transition-colors lg:px-2.5 lg:py-3 xl:px-4 2xl:px-6 ${
                  active ? 'bg-veil/[0.06] text-foam' : 'text-foam/70 hover:text-foam'
                }`}
              >
                <span className="block font-serif text-[15px] font-semibold tracking-wider lg:text-base xl:text-lg">{t.ja}</span>
                <span className="block whitespace-nowrap text-[11px] text-mist lg:hidden xl:block xl:text-xs">({t.en})</span>
                {active && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-elma shadow-[0_0_12px_var(--color-elma)]" />}
              </button>
            )
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2 max-md:gap-1.5 lg:ml-0">
          <TourButton />
          <SearchButton />
          <ThemeToggle />
          {/* 手机端改为吸底迷你播放条（MobileMiniPlayer） */}
          <div className="max-md:hidden">
            <PlayerCapsule />
          </div>
        </div>
      </div>
    </header>
  )
}

/** 重新打开序章卡片（可从那里开始导览） */
function TourButton() {
  const openWelcome = useTourStore((s) => s.openWelcome)
  return (
    <button
      onClick={openWelcome}
      title="开启故事导览"
      aria-label="开启故事导览"
      className="flex h-10 items-center gap-1.5 rounded-xl border border-veil/10 bg-veil/[0.04] px-3 text-sm text-foam/85 transition hover:border-veil/20 hover:text-foam max-md:w-10 max-md:justify-center max-md:px-0 md:h-[52px]"
    >
      <Compass className="size-4 text-accent" />
      <span className="hidden whitespace-nowrap font-serif 2xl:inline">开启导览</span>
    </button>
  )
}

/** ☀ 夏日白昼 / ☾ 八月月光：显示当前主题，点击切换到另一套 */
export function ThemeToggle({ className = '' }: { className?: string }) {
  const theme = useThemeStore((s) => s.theme)
  const toggle = useThemeStore((s) => s.toggleTheme)
  const light = theme === 'light'
  const onClick = () => {
    // 仅在切换的瞬间开启全局颜色过渡，避免平时的交互动画被拖慢
    const root = document.documentElement
    root.classList.add('theme-transition')
    toggle()
    window.setTimeout(() => root.classList.remove('theme-transition'), 450)
  }
  return (
    <button
      onClick={onClick}
      title={light ? '切换到「八月月光」深色主题' : '切换到「夏日白昼」浅色主题'}
      aria-label={light ? '切换到深色主题' : '切换到浅色主题'}
      className={`flex h-10 items-center gap-1.5 rounded-xl max-md:w-10 max-md:justify-center max-md:px-0 md:h-[52px] border border-veil/10 bg-veil/[0.04] px-3 text-sm text-foam/85 transition hover:border-veil/20 hover:text-foam ${className}`}
    >
      {light ? <Sun className="size-4 text-accent" /> : <Moon className="size-4 text-accent" />}
      <span className="hidden whitespace-nowrap font-serif md:inline lg:hidden 2xl:inline">{light ? '夏日白昼' : '八月月光'}</span>
    </button>
  )
}

/** 点击 Logo 返回 Home 档案总大厅；标题下方一行是篇章切换胶囊（如「Part 2 · 时空书信 ▾」） */
export function Logo() {
  const goHome = useRouteStore((s) => s.goHome)
  return (
    <div className="flex items-center gap-3 max-md:gap-2">
      <button type="button" onClick={goHome} title="返回档案总大厅" aria-label="返回档案总大厅" className="shrink-0 rounded-md transition hover:opacity-75">
        <LogoMark />
      </button>
      <div className="leading-tight">
        <h1 className="whitespace-nowrap font-display text-xl max-md:text-[16px] font-semibold tracking-wide text-foam xl:text-2xl">
          <button type="button" onClick={goHome} title="返回档案总大厅" className="transition hover:opacity-75">
            YORUSHIKA ARCHIVE
          </button>
        </h1>
        {/* 篇章切换胶囊：占据原副标题行，不挤占视图导航的宽度 */}
        <div className="-mt-0.5 md:mt-0">
          <ArcSwitcher compact />
        </div>
      </div>
    </div>
  )
}

export function LogoMark({ className = 'h-7 w-10 max-md:h-6 max-md:w-8' }: { className?: string }) {
  return (
      <svg viewBox="0 0 40 28" className={`text-foam ${className}`} aria-hidden>
        <circle cx="20" cy="14" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="M12 14a8 8 0 0 1 3.5-6.6M28 14a8 8 0 0 1-3.5 6.6M12 14a8 8 0 0 0 3.5 6.6M28 14a8 8 0 0 0-3.5-6.6" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M4 14l4-4M4 14l4 4M36 14l-4-4M36 14l-4 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
  )
}
