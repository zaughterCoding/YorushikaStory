// Part 4 手机底部导航（< md）：画廊漫游 / 文学书架 / 画集图鉴。
import { BookOpen, Frame, LayoutGrid, type LucideIcon } from 'lucide-react'
import { useGentouStore } from '../../store/useGentouStore'
import type { GentouViewId } from '../../types'

const TABS: { id: GentouViewId; label: string; icon: LucideIcon }[] = [
  { id: 'gallery', label: '画廊漫游', icon: Frame },
  { id: 'library', label: '文学书架', icon: BookOpen },
  { id: 'catalogue', label: '画集图鉴', icon: LayoutGrid },
]

export const GENTOU_TAB_BAR_H = 56

export function GentouMobileTabBar() {
  const view = useGentouStore((s) => s.view)
  const setView = useGentouStore((s) => s.setView)
  return (
    <nav
      aria-label="Part 4 视图"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-veil/10 bg-deep/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <div className="grid grid-cols-3" style={{ height: GENTOU_TAB_BAR_H }}>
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
