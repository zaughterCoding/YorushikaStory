// 叙事时代轴：按 chapters.json 的 order 排列（自白 → 幼年期 → … → 余韵），左侧为磁带计数刻度。
// 当前面的章节正常显示，另一面淡出；点击另一面的章节会自动翻面。
import { plagChapters } from '../../data'
import { usePlagiarismStore } from '../../store/usePlagiarismStore'
import type { TapeSide } from '../../types'
import { SIDE_COLOR } from '../map/geo'
import { PERSPECTIVE_LABEL, SIDE_META, shortTitleZh } from './meta'

/** 刻度：仿卡带机三位计数器，A / B 面各自从 000 起算，每章前进 045 */
const counterOf = (side: TapeSide, order: number) => {
  const first = plagChapters.find((c) => c.side === side)!.order
  return String((order - first) * 45).padStart(3, '0')
}

export function EraAxis({ onPicked }: { onPicked?: () => void }) {
  const side = usePlagiarismStore((s) => s.side)
  const activeChapterId = usePlagiarismStore((s) => s.activeChapterId)
  const selectChapter = usePlagiarismStore((s) => s.selectChapter)

  return (
    <ol className="relative space-y-0.5" aria-label="叙事时代轴">
      {plagChapters.map((ch, i) => {
        const prev = plagChapters[i - 1]
        const newSide = !prev || prev.side !== ch.side
        const on = ch.id === activeChapterId
        const dim = ch.side !== side
        const c = SIDE_COLOR[ch.side]
        return (
          <li key={ch.id}>
            {newSide && (
              <p className="mb-1 mt-2 flex items-center gap-2 pl-[3.25rem] text-[10px] uppercase tracking-[0.25em] first:mt-0" style={{ color: c, opacity: dim ? 0.55 : 1 }}>
                <span className="font-display text-xs font-semibold">Side {ch.side}</span>
                <span lang="ja" className="font-serif normal-case tracking-widest">· {SIDE_META[ch.side].ja}</span>
                <span className="h-px flex-1" style={{ background: `color-mix(in oklab, ${c} 30%, transparent)` }} />
              </p>
            )}
            <button
              onClick={() => {
                selectChapter(ch.id)
                onPicked?.()
              }}
              aria-current={on ? 'true' : undefined}
              className={`group relative flex w-full items-stretch gap-3 rounded-lg py-1.5 pr-2 text-left transition ${on ? 'bg-veil/[0.06]' : 'hover:bg-veil/[0.04]'}`}
              style={{ opacity: dim && !on ? 0.5 : 1 }}
            >
              {/* 磁带计数 */}
              <span className="w-9 shrink-0 pt-0.5 text-right font-mono text-[10px] text-mist">{counterOf(ch.side, ch.order)}</span>
              {/* 刻度线与节点 */}
              <span className="relative w-3 shrink-0">
                <span className="absolute inset-y-[-6px] left-1/2 w-px -translate-x-1/2" style={{ background: `color-mix(in oklab, ${c} 35%, transparent)` }} />
                <span
                  className="absolute left-1/2 top-1.5 size-2.5 -translate-x-1/2 rounded-full border-2 transition-transform group-hover:scale-110"
                  style={{ borderColor: c, background: on ? c : 'var(--color-deep)', boxShadow: on ? `0 0 10px ${c}` : undefined }}
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline gap-2">
                  <span className="font-serif text-[13px] font-semibold tracking-wide" style={{ color: on ? c : undefined }}>
                    {ch.eraLabel}
                  </span>
                  <span className="shrink-0 text-[10px] text-mist">{PERSPECTIVE_LABEL[ch.perspective]}</span>
                </span>
                <span className={`mt-0.5 block truncate text-xs ${on ? 'text-foam/85' : 'text-mist'}`}>{shortTitleZh(ch.titleZh)}</span>
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
