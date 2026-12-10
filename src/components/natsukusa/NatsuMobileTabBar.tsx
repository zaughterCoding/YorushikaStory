// Part 1 手机底部导航（< md）：胶片放映 / 意象萌芽 / 双专胶卷。
import { Film, Sprout, GalleryHorizontalEnd, type LucideIcon } from 'lucide-react'
import { useNatsuStore } from '../../store/useNatsuStore'
import type { NatsuViewId } from '../../types'

const TABS: { id: NatsuViewId; label: string; icon: LucideIcon }[] = [
  { id: 'projector', label: '胶片放映', icon: Film },
  { id: 'origins', label: '意象萌芽', icon: Sprout },
  { id: 'rolls', label: '双专胶卷', icon: GalleryHorizontalEnd },
]

export const NATSU_TAB_BAR_H = 56

export function NatsuMobileTabBar() {
  const view = useNatsuStore((s) => s.view)
  const setView = useNatsuStore((s) => s.setView)
  return (
    <nav
      aria-label="Part 1 视图"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-veil/10 bg-deep/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <div className="grid grid-cols-3" style={{ height: NATSU_TAB_BAR_H }}>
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
