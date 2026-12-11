// Part 6 手机底部导航（< md）：黑胶试听 / 联动与出处 / 发行年表。
import { Disc3, Link2, CalendarRange, type LucideIcon } from 'lucide-react'
import { useExtrasStore } from '../../store/useExtrasStore'
import type { ExtrasViewId } from '../../types'

const TABS: { id: ExtrasViewId; label: string; icon: LucideIcon }[] = [
  { id: 'listening', label: '黑胶试听', icon: Disc3 },
  { id: 'origins', label: '联动与出处', icon: Link2 },
  { id: 'chronology', label: '发行年表', icon: CalendarRange },
]

export const EXTRAS_TAB_BAR_H = 56

export function ExtrasMobileTabBar() {
  const view = useExtrasStore((s) => s.view)
  const setView = useExtrasStore((s) => s.setView)
  return (
    <nav
      aria-label="Part 6 视图"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-veil/10 bg-deep/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <div className="grid grid-cols-3" style={{ height: EXTRAS_TAB_BAR_H }}>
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
