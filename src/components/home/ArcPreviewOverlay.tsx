// 展厅预告浮层：点击未开放（策展制作中 / 敬请期待）的篇章时出现，介绍收录专辑与规划中的互动形式。
// 桌面端居中卡片，手机端底部抽屉；Esc / 点遮罩 / 关闭按钮关闭。氛围背景同步换成该展厅色调（见 App Backdrop）。
import { AnimatePresence, motion } from 'framer-motion'
import { MailPlus, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { arcById, partLabel, STATUS_LABEL_ZH } from '../../config/arcs'
import { useRouteStore } from '../../store/useRouteStore'
import { useArcAccent } from '../layout/ArcSwitcher'
import { REPO_URL } from '../photo/photo'
import { CarrierGlyph } from './CarrierGlyph'

export function ArcPreviewOverlay() {
  const previewArcId = useRouteStore((s) => s.previewArcId)
  const close = useRouteStore((s) => s.closePreview)
  const arc = previewArcId ? arcById.get(previewArcId) : null
  const accentOf = useArcAccent()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!arc) return
    const prevFocus = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      prevFocus?.focus?.()
    }
  }, [arc, close])

  return (
    <AnimatePresence>
      {arc && (
        <motion.div
          key="arc-preview"
          className="fixed inset-0 z-[60] flex items-end justify-center bg-abyss/50 backdrop-blur-sm md:items-center md:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          onClick={(e) => e.target === e.currentTarget && close()}
        >
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-labelledby="arc-preview-title"
            className="glass-panel relative max-h-[88dvh] w-full overflow-y-auto !bg-deep/95 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 max-md:!rounded-b-none max-md:!rounded-t-3xl sm:px-8 md:max-w-lg md:pb-8 md:pt-8"
            style={{ '--arc': accentOf(arc) } as React.CSSProperties}
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          >
            <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 bg-[var(--arc)] max-md:hidden" />
            <div className="mx-auto -mt-2 mb-3 h-1 w-10 rounded-full bg-veil/15 md:hidden" aria-hidden />
            <button
              ref={closeRef}
              type="button"
              onClick={close}
              aria-label="关闭展厅预告"
              className="absolute right-3 top-3 grid size-10 place-items-center rounded-full text-mist transition hover:bg-veil/[0.06] hover:text-foam"
            >
              <X className="size-5" />
            </button>

            <div className="flex items-center gap-2 pr-10">
              <span className="font-mono text-[11px] tracking-[0.2em] text-[var(--arc)]">{partLabel(arc)}</span>
              <span className="rounded-full border border-dashed border-[var(--arc)]/50 px-2 py-px text-[10.5px] text-[var(--arc)]">
                {STATUS_LABEL_ZH[arc.status]}
              </span>
            </div>

            <div className="mt-5 flex items-start gap-4">
              <div className="min-w-0 flex-1">
                <h2 id="arc-preview-title" lang="ja" className="font-serif text-[28px] font-medium leading-snug tracking-wide text-foam">
                  {arc.titleJa}
                </h2>
                <p className="mt-0.5 text-sm text-foam/70">
                  {arc.titleZh} <span className="text-mist">· {arc.years}</span>
                </p>
              </div>
              <CarrierGlyph arcId={arc.id} className="size-14 shrink-0 text-[var(--arc)]" />
            </div>

            <p className="mt-4 font-serif text-[15px] leading-[1.9] text-foam/85">{arc.introZh}</p>

            <dl className="mt-6 space-y-5 text-[13px]">
              <div>
                <dt className="text-[11px] uppercase tracking-[0.25em] text-mist">收录 · Albums</dt>
                <dd className="mt-2">
                  {arc.albums.length ? (
                    <ul className="divide-y divide-veil/[0.07] border-y border-veil/[0.07]">
                      {arc.albums.map((al) => (
                        <li key={al.titleJa} className="flex items-baseline gap-3 py-2">
                          <span lang="ja" className="font-serif text-foam/90">
                            『{al.titleJa}』
                          </span>
                          <span className="truncate text-mist">{al.titleZh}</span>
                          <span className="ml-auto shrink-0 font-mono text-[11px] text-mist">
                            {al.year}
                            {al.kind ? ` · ${al.kind}` : ''}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-foam/75">未收录单曲与影视联动作品，持续补充。</p>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.25em] text-mist">载体 · Carrier</dt>
                <dd className="mt-2 text-foam/85">{arc.carrierLabelZh}</dd>
              </div>
              <div>
                <dt className="text-[11px] uppercase tracking-[0.25em] text-mist">规划中的互动</dt>
                <dd className="mt-2">
                  <ul className="space-y-1.5">
                    {arc.plannedFeaturesZh.map((f) => (
                      <li key={f} className="flex items-start gap-2 text-foam/80">
                        <span className="mt-[7px] size-1 shrink-0 rounded-full bg-[var(--arc)]" aria-hidden />
                        {f}
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            </dl>

            <div className="mt-7 flex flex-col gap-3 border-t border-veil/10 pt-5 sm:flex-row sm:items-center">
              <p className="flex-1 text-[12.5px] leading-relaxed text-mist">
                {arc.status === 'in_progress' ? '这间展厅正在策展制作中。' : '这间展厅尚在规划。'}
                欢迎在 GitHub 一起补充数据与考据。
              </p>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[var(--arc)]/40 px-4 text-sm text-[var(--arc)] transition hover:bg-[var(--arc)]/10"
              >
                <MailPlus className="size-4" /> 参与共创
              </a>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
