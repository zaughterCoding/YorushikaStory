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

export function LogoMark({ className = 'h-7 w-[42px] max-md:h-6 max-md:w-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 206.3 138.3" fill="currentColor" className={`text-foam ${className}`} aria-hidden>
      <path d="M103.14,0c-36.23,0-65.7,31-65.7,69.13s29.47,69.13,65.7,69.13,65.7-31,65.7-69.13S139.36,0,103.14,0Zm0,134.66C68.9,134.66,41,105.27,41,69.13S68.89,3.61,103.14,3.61s62.1,29.39,62.1,65.52S137.37,134.66,103.14,134.66Z" />
      <path d="M193.88,51.43a161.47,161.47,0,0,0-13-13.79,143.28,143.28,0,0,0-16.1-13.06,72.33,72.33,0,0,1,0,88,142.18,142.18,0,0,0,16.1-13.06,161.08,161.08,0,0,0,13-13.77,146.16,146.16,0,0,0,12.41-17.16A143.4,143.4,0,0,0,193.88,51.43Z" />
      <path d="M41.77,24.21c-1.11.77-2.24,1.56-3.36,2.4a143.35,143.35,0,0,0-13,10.87,160.47,160.47,0,0,0-13,13.84A144.38,144.38,0,0,0,0,68.57,144.89,144.89,0,0,0,12.4,85.8a160.85,160.85,0,0,0,13,13.86,142.24,142.24,0,0,0,13,10.87c1.1.84,2.22,1.63,3.34,2.39a72.42,72.42,0,0,1,0-88.71Z" />
      <path d="M109.27,22a78.54,78.54,0,0,0-2-7.89,57.33,57.33,0,0,0-2.34-6.51c-.14-.34-.3-.69-.45-1l-.06-.15-.1-.2-.39-.57-.79-1.14-.88,1.23-.32.48-.09.2-.07.16c-.15.33-.31.68-.45,1A57.49,57.49,0,0,0,99,14.07,76.34,76.34,0,0,0,97,22a87.13,87.13,0,0,0-1.15,31.13l0,.37a83.51,83.51,0,0,0,2.84,15.76,44.55,44.55,0,0,1,1.6,15.58,47.49,47.49,0,0,1-2,9,64.34,64.34,0,0,0-1.68,6.7,32.42,32.42,0,0,0-.4,7.93,69.4,69.4,0,0,0,.79,7.88,52.26,52.26,0,0,0,4.2,14.42c.16.35.33.69.5,1l.07.14.1.22.14.24.28.43.73,1,0,0,0,0,.82-1.08.22-.37.13-.24a2,2,0,0,0,.1-.21l.08-.15c.17-.34.33-.68.5-1a52.6,52.6,0,0,0,4.2-14.42,72.19,72.19,0,0,0,.79-7.89,32.31,32.31,0,0,0-.4-7.92,66.72,66.72,0,0,0-1.67-6.69,46.68,46.68,0,0,1-2-9,44.86,44.86,0,0,1,1.59-15.59,84.34,84.34,0,0,0,2.85-15.76l0-.39a103.65,103.65,0,0,0,.84-15.35A103.07,103.07,0,0,0,109.27,22Z" />
    </svg>
  )
}
