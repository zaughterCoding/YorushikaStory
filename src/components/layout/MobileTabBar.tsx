// 手机端（< md）固定底部导航：四个主视图入口，适配 iOS 底部安全区。桌面端不渲染（md:hidden）。
import { BookOpenText, Library, Mail, MapPinned, type LucideIcon } from 'lucide-react'
import { useArchiveStore } from '../../store/useArchiveStore'
import type { ViewId } from '../../types'

const TABS: { id: ViewId; label: string; icon: LucideIcon }[] = [
  { id: 'letters', label: '書信', icon: Mail },
  { id: 'intertext', label: '文学', icon: BookOpenText },
  { id: 'pilgrimage', label: '巡礼', icon: MapPinned },
  { id: 'archive', label: '図鑑', icon: Library },
]

/** 底栏高度（不含安全区），迷你播放条与页面留白据此计算 */
export const TAB_BAR_H = 56

export function MobileTabBar() {
  const view = useArchiveStore((s) => s.view)
  const setView = useArchiveStore((s) => s.setView)
  return (
    <nav
      aria-label="主视图"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-veil/10 bg-deep/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
    >
      <div className="grid grid-cols-4" style={{ height: TAB_BAR_H }}>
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
              {active && <span className="absolute inset-x-6 top-0 h-0.5 rounded-full bg-elma" />}
              <Icon className={`size-5 ${active ? 'text-elma' : ''}`} strokeWidth={active ? 2.2 : 1.8} />
              <span className="font-serif text-[11px] tracking-wider">{label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
