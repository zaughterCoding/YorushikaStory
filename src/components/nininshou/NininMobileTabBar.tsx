// Part 5 手机底部导航（< md）：书简与原稿 / 引用与互文 / 全曲目目录。
import { ListMusic, Mail, Quote, type LucideIcon } from 'lucide-react'
import { useNininStore } from '../../store/useNininStore'
import type { NininViewId } from '../../types'

const TABS: { id: NininViewId; label: string; icon: LucideIcon }[] = [
  { id: 'letters', label: '书简与原稿', icon: Mail },
  { id: 'quotes', label: '引用与互文', icon: Quote },
  { id: 'tracks', label: '全曲目目录', icon: ListMusic },
]

export const NININ_TAB_BAR_H = 56

export function NininMobileTabBar() {
  const view = useNininStore((s) => s.view)
  const setView = useNininStore((s) => s.setView)
  return (
    <nav
      aria-label="Part 5 视图"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-veil/10 bg-deep/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <div className="grid grid-cols-3" style={{ height: NININ_TAB_BAR_H }}>
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = id === view
          return (
            <button
              key={id}
              onClick={() => {
                setView(id)
                window.scrollTo({ top: 0 })
              }}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors ${active ? 'text-foam' : 'text-mist'}`}
            >
              {active && <span className="absolute inset-x-8 top-0 h-0.5 rounded-full bg-accent" />}
              <Icon className={`size-5 ${active ? 'text-accent' : ''}`} strokeWidth={active ? 2.2 : 1.8} />
              <span className="font-serif text-[11px] tracking-wider">{label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
