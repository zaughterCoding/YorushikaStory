// 篇章切换胶囊：显示当前所在篇章（如「Part 2 · 时空书信 ▾」），下拉预览全部 6 个展厅或返回总大厅。
// 可进入的篇章直接切换；未开放的篇章回到大厅并打开预告浮层。
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Landmark } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { ARCS, arcById, partLabel, STATUS_LABEL_ZH, type ArcMeta } from '../../config/arcs'
import { selectArcId, useRouteStore } from '../../store/useRouteStore'
import { useTheme } from '../../theme'

/** 篇章强调色（随主题） */
export const useArcAccent = () => {
  const theme = useTheme()
  return (a: ArcMeta) => (theme === 'light' ? a.accentColorLight : a.accentColorDark)
}

export function ArcSwitcher({ compact = false }: { compact?: boolean }) {
  const arcId = useRouteStore(selectArcId)
  const enterArc = useRouteStore((s) => s.enterArc)
  const goHome = useRouteStore((s) => s.goHome)
  const accent = useArcAccent()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuId = useId()
  const current = arcId ? arcById.get(arcId) : null

  // 点外部 / Esc 关闭
  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => !rootRef.current?.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!current) return null
  const pick = (a: ArcMeta) => {
    setOpen(false)
    if (a.id !== current.id) enterArc(a.id)
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        title="切换篇章 / 返回档案总大厅"
        className={
          compact
            ? 'inline-flex items-center gap-1 rounded-full py-0.5 text-[11px] text-mist transition hover:text-foam active:text-foam md:-ml-2 md:border md:border-veil/10 md:bg-veil/[0.04] md:px-2 md:text-xs md:text-foam/75 md:hover:border-veil/25 xl:text-[13px]'
            : 'inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-veil/10 bg-veil/[0.04] pl-2.5 pr-2 text-[13px] text-foam/85 transition hover:border-veil/25 hover:text-foam'
        }
      >
        <span className="size-1.5 shrink-0 rounded-full" style={{ background: accent(current) }} aria-hidden />
        <span className="font-serif">
          Part {current.partNumber} · {current.titleZh}
        </span>
        <ChevronDown className={`size-3.5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            id={menuId}
            role="menu"
            aria-label="篇章"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="glass-panel absolute left-0 top-full z-50 mt-2 w-[21rem] !rounded-xl !bg-deep p-1.5 max-md:fixed max-md:inset-x-3 max-md:top-[calc(env(safe-area-inset-top)+58px)] max-md:mt-0 max-md:w-auto"
          >
            <p className="px-2.5 pb-1 pt-1.5 text-[10px] uppercase tracking-[0.25em] text-mist">Exhibition Halls · 六展厅</p>
            <ul className="space-y-0.5">
              {ARCS.map((a) => {
                const here = a.id === current.id
                const c = accent(a)
                return (
                  <li key={a.id}>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => pick(a)}
                      aria-current={here ? 'page' : undefined}
                      className={`flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition ${here ? 'bg-veil/[0.06]' : 'hover:bg-veil/[0.04]'}`}
                    >
                      <span className="w-12 shrink-0 font-mono text-[10px] tracking-wider" style={{ color: c }}>
                        {partLabel(a)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-serif text-sm text-foam">
                          <span lang="ja">{a.titleJa}</span>
                          <span className="ml-1.5 text-xs text-mist">{a.titleZh}</span>
                        </span>
                        <span className="block truncate text-[11px] text-mist">
                          {a.years} · {a.carrierShortZh}
                        </span>
                      </span>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] ${a.status === 'available' ? '' : 'text-mist'}`}
                        style={a.status === 'available' ? { color: c, background: `color-mix(in oklab, ${c} 12%, transparent)` } : undefined}
                      >
                        {here ? '当前' : STATUS_LABEL_ZH[a.status]}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                goHome()
              }}
              className="mt-1 flex w-full items-center gap-2 rounded-lg border-t border-veil/[0.07] px-2.5 py-2.5 text-left text-sm text-foam/80 transition hover:bg-veil/[0.04] hover:text-foam"
            >
              <Landmark className="size-4 text-accent" />
              返回档案总大厅
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
