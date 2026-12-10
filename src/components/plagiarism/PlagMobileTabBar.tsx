// Part 3 手机底部导航（< md）：磁带与档案 / 盗作与溯源 / 曲目陈列。
import { Disc3, ListMusic, SearchCheck, type LucideIcon } from 'lucide-react'
import { usePlagiarismStore } from '../../store/usePlagiarismStore'
import type { PlagiarismViewId } from '../../types'

const TABS: { id: PlagiarismViewId; label: string; icon: LucideIcon }[] = [
  { id: 'tape', label: '磁带档案', icon: Disc3 },
  { id: 'sources', label: '盗作溯源', icon: SearchCheck },
  { id: 'tracks', label: '曲目陈列', icon: ListMusic },
]

export const PLAG_TAB_BAR_H = 56

export function PlagMobileTabBar() {
  const view = usePlagiarismStore((s) => s.view)
  const setView = usePlagiarismStore((s) => s.setView)
  return (
    <nav aria-label="Part 3 视图" className="fixed inset-x-0 bottom-0 z-40 border-t border-veil/10 bg-deep/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <div className="grid grid-cols-3" style={{ height: PLAG_TAB_BAR_H }}>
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
              {active && <span className="absolute inset-x-8 top-0 h-0.5 rounded-full bg-elma" />}
              <Icon className={`size-5 ${active ? 'text-elma' : ''}`} strokeWidth={active ? 2.2 : 1.8} />
              <span className="font-serif text-[11px] tracking-wider">{label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
