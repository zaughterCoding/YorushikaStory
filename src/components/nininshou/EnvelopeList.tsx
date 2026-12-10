// 可拆封邮筒 / 书简队列：按幕次分组陈列全部往来书简；当前书简呈「已拆封」展开态。
import { motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { NININ_ACTS, NININ_ACT_LABEL, nininLetters, nininSongById } from '../../data'
import { useNininStore, type NininActFilter } from '../../store/useNininStore'

export function ActFilterBar() {
  const actFilter = useNininStore((s) => s.actFilter)
  const setActFilter = useNininStore((s) => s.setActFilter)
  const options: { id: NininActFilter; label: string }[] = [
    { id: 'all', label: `全部 ${nininLetters.length}` },
    ...NININ_ACTS.map((a) => ({ id: a, label: `第${NININ_ACT_LABEL[a].no}幕` })),
  ]
  return (
    <div role="radiogroup" aria-label="幕次筛选" className="flex flex-wrap gap-1">
      {options.map((o) => {
        const on = actFilter === o.id
        return (
          <button
            key={o.id}
            role="radio"
            aria-checked={on}
            onClick={() => setActFilter(o.id)}
            className={`rounded-full px-2.5 py-0.5 text-xs transition ${on ? 'bg-foam text-abyss' : 'text-foam/70 hover:bg-veil/[0.05] hover:text-foam'}`}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}

export function EnvelopeList({ onOpen }: { onOpen?: (id: string) => void }) {
  const actFilter = useNininStore((s) => s.actFilter)
  const activeId = useNininStore((s) => s.activeLetterId)
  const openLetter = useNininStore((s) => s.openLetter)
  const acts = actFilter === 'all' ? NININ_ACTS : [actFilter]
  const rootRef = useRef<HTMLDivElement>(null)
  // 从呼应芯片 / 意象 / 导览切换书简时，把已拆封的信封滚进视野（仅在队列自身的滚动容器内）
  useEffect(() => {
    const el = rootRef.current?.querySelector<HTMLElement>('[aria-current="true"]')
    const scroller = el?.closest<HTMLElement>('[data-envelope-scroller]')
    if (!el || !scroller) return
    const a = el.getBoundingClientRect()
    const b = scroller.getBoundingClientRect()
    if (a.top < b.top + 90 || a.bottom > b.bottom) scroller.scrollBy({ top: a.top - b.top - b.height / 3, behavior: 'smooth' })
  }, [activeId, actFilter])
  return (
    <div ref={rootRef} className="space-y-4">
      {acts.map((act) => (
        <section key={act} aria-label={`第 ${NININ_ACT_LABEL[act].no} 幕`}>
          <h3 className="mb-1.5 flex items-baseline gap-2 font-serif text-xs tracking-[0.18em] text-mist">
            <span className="text-[var(--redpen)]">第{NININ_ACT_LABEL[act].no}幕</span>
            {NININ_ACT_LABEL[act].zh}
          </h3>
          <ul className="space-y-1.5">
            {nininLetters
              .filter((l) => l.act === act)
              .map((l) => {
                const opened = l.id === activeId
                return (
                  <li key={l.id}>
                    <button
                      onClick={() => {
                        openLetter(l.id)
                        onOpen?.(l.id)
                      }}
                      aria-current={opened ? 'true' : undefined}
                      className={`group relative flex w-full items-center gap-3 overflow-hidden rounded-lg border px-2.5 py-2 text-left transition ${
                        opened
                          ? 'border-[var(--redpen)]/45 bg-[var(--envelope)] shadow-[0_8px_22px_-14px_var(--redpen)]'
                          : 'border-[var(--envelope-edge)]/70 bg-[var(--envelope)]/55 hover:bg-[var(--envelope)]'
                      }`}
                    >
                      <EnvelopeGlyph opened={opened} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline gap-1.5">
                          <span className="font-serif text-[11px] tabular-nums text-[var(--redpen)]">{String(l.order).padStart(2, '0')}</span>
                          <span className="truncate font-serif text-[13px] text-foam">{l.envelopeLabel.replace(/^封筒 \d+ · /, '')}</span>
                        </span>
                        <span lang="ja" className="block truncate text-[11px] text-mist">
                          {l.relatedSongIds.map((id) => nininSongById.get(id)?.titleJa).join(' / ')}
                        </span>
                      </span>
                      <span className="shrink-0 text-[10px] text-mist">{l.postmarkLabel.split(' / ')[0]}</span>
                    </button>
                  </li>
                )
              })}
          </ul>
        </section>
      ))}
    </div>
  )
}

/** 极简信封：封口线；拆封后封舌翻起、露出信纸一角 */
function EnvelopeGlyph({ opened }: { opened: boolean }) {
  return (
    <svg viewBox="0 0 32 24" className="h-6 w-8 shrink-0" aria-hidden>
      {opened && (
        <motion.rect
          x="7"
          width="18"
          height="14"
          rx="1"
          fill="var(--genko-paper)"
          stroke="var(--inkgreen)"
          strokeOpacity="0.5"
          initial={{ y: 9 }}
          animate={{ y: 2 }}
          transition={{ duration: 0.35 }}
        />
      )}
      <rect x="2" y="7" width="28" height="16" rx="2" fill="var(--envelope)" stroke="var(--envelope-edge)" />
      <motion.path
        d="M2.5 7.5 L16 17 L29.5 7.5"
        fill="none"
        stroke={opened ? 'var(--redpen)' : 'var(--envelope-edge)'}
        strokeWidth="1.3"
        initial={false}
        animate={{ d: opened ? 'M2.5 7.5 L16 1 L29.5 7.5' : 'M2.5 7.5 L16 17 L29.5 7.5' }}
        transition={{ duration: 0.35 }}
      />
      {!opened && <circle cx="16" cy="16" r="2" fill="var(--redpen)" opacity="0.75" />}
    </svg>
  )
}
