// 茶封筒目次：木制信箱的卡槽里插着一列牛皮纸茶封筒（邮票 + 邮戳 + 拉线封口 + 手写序号）。
// 当前书简的信封从卡槽里浮起、封舌翻开，露出信笺一角与「少年より · 先生宛」朱印。
import { motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { NININ_ACTS, NININ_ACT_LABEL, nininLetters, nininSongById } from '../../data'
import { useNininStore, type NininActFilter } from '../../store/useNininStore'
import type { Correspondence } from '../../types'
import { PERSPECTIVE_META } from './meta'

/** 邮戳上的发行字样 */
export const POSTMARK_ISSUER = '書簡郵便 2026'

const KANJI_DIGIT = '〇一二三四五六七八九'
/** 01 → 〇一，14 → 一四 */
export const kanjiNo = (n: number) =>
  String(n)
    .padStart(2, '0')
    .split('')
    .map((d) => KANJI_DIGIT[Number(d)])
    .join('')

export function ActFilterBar({ onWood = false }: { onWood?: boolean }) {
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
            className={`rounded-full px-2.5 py-0.5 text-xs transition ${
              onWood
                ? on
                  ? 'bg-[#f3e9d6] text-[#3b2a1a] shadow-sm'
                  : 'text-[#f3e9d6]/75 hover:bg-white/10 hover:text-[#f3e9d6]'
                : on
                  ? 'bg-foam text-abyss'
                  : 'text-foam/70 hover:bg-veil/[0.05] hover:text-foam'
            }`}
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
  // 从呼应芯片 / 意象 / 导览切换书简时，把浮起的信封滚进视野（仅在信箱自身的滚动容器内）
  useEffect(() => {
    const el = rootRef.current?.querySelector<HTMLElement>('[aria-current="true"]')
    const scroller = el?.closest<HTMLElement>('[data-envelope-scroller]')
    if (!el || !scroller) return
    const a = el.getBoundingClientRect()
    const b = scroller.getBoundingClientRect()
    if (a.top < b.top + 110 || a.bottom > b.bottom) scroller.scrollBy({ top: a.top - b.top - b.height / 3, behavior: 'smooth' })
  }, [activeId, actFilter])
  return (
    <div ref={rootRef} className="space-y-4">
      {acts.map((act) => (
        <section key={act} aria-label={`第 ${NININ_ACT_LABEL[act].no} 幕`}>
          {/* 卡槽隔板：黄铜铭牌 */}
          <h3 className="mb-2 flex items-center gap-2">
            <span
              className="rounded-[2px] px-2 py-px font-serif text-[11px] tracking-[0.2em] text-[#3b2a12] shadow-[inset_0_1px_0_rgb(255_255_255/0.5),0_1px_2px_rgb(0_0_0/0.35)]"
              style={{ background: 'linear-gradient(180deg, var(--brass-hi), var(--brass))' }}
            >
              第{NININ_ACT_LABEL[act].no}幕 · {NININ_ACT_LABEL[act].zh}
            </span>
            <span className="h-px flex-1 bg-black/25 shadow-[0_1px_0_rgb(255_255_255/0.12)]" />
          </h3>
          <ul className="space-y-2" style={{ perspective: 900 }}>
            {nininLetters
              .filter((l) => l.act === act)
              .map((l) => (
                <li key={l.id}>
                  <KraftEnvelope
                    letter={l}
                    opened={l.id === activeId}
                    onClick={() => {
                      openLetter(l.id)
                      onOpen?.(l.id)
                    }}
                  />
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function KraftEnvelope({ letter: l, opened, onClick }: { letter: Correspondence; opened: boolean; onClick: () => void }) {
  const first = nininSongById.get(l.relatedSongIds[0])
  const season = l.postmarkLabel.split(' / ')[0]
  const stampColor = first ? PERSPECTIVE_META[first.perspective].color : 'var(--inkgreen)'
  return (
    <motion.button
      onClick={onClick}
      aria-current={opened ? 'true' : undefined}
      aria-label={`封筒${kanjiNo(l.order)}：${l.titleZh}`}
      initial={false}
      animate={opened ? { marginTop: 24, y: -3, rotateX: 7, scale: 1.02 } : { marginTop: 0, y: 0, rotateX: 0, scale: 1 }}
      whileHover={opened ? undefined : { y: -2 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      style={{ transformOrigin: '50% 100%', transformStyle: 'preserve-3d' }}
      className={`kraft paper-crease relative block w-full rounded-[3px] text-left ${
        opened
          ? 'shadow-[0_22px_30px_-14px_var(--kraft-shadow),0_0_0_1.5px_var(--redpen)]'
          : 'shadow-[0_3px_0_-1px_rgb(0_0_0/0.18),0_6px_12px_-8px_var(--kraft-shadow)]'
      }`}
    >
      {/* 抽出的信笺一角 + 「少年より · 先生宛」朱印（在封舌后面） */}
      {opened && (
        <motion.span
          aria-hidden
          initial={{ y: 6, opacity: 0 }}
          animate={{ y: -22, opacity: 1 }}
          transition={{ delay: 0.18, duration: 0.4 }}
          className="genko-paper absolute left-[12%] right-[12%] top-0 z-[1] flex h-[30px] items-start justify-end !rounded-b-none !rounded-t-[2px] px-2 pt-1"
        >
          <span className="seal -rotate-6 px-1 py-0.5 text-[9px] tracking-wider">少年より · 先生宛</span>
        </motion.span>
      )}
      {/* 封舌：合上时朝下压住信封，拆开时沿上缘向上翻起 */}
      <motion.span
        aria-hidden
        className="absolute inset-x-0 top-0 z-[2] h-[18px] origin-top"
        initial={false}
        animate={{ rotateX: opened ? 180 : 0, opacity: opened ? 0.7 : 0.9 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        style={{
          clipPath: 'polygon(0 0, 100% 0, 50% 100%)',
          background: 'linear-gradient(180deg, var(--kraft-deep), color-mix(in oklab, var(--kraft-deep) 82%, black))',
        }}
      />

      <span className="relative z-[3] flex items-center gap-2.5 px-2.5 pb-2 pt-[18px]">
        {/* 拉线封口：两枚纸扣 + 绕线；拆封后线松开 */}
        <svg viewBox="0 0 20 44" className="h-10 w-4 shrink-0" aria-hidden>
          <circle cx="10" cy="10" r="6" fill="var(--kraft-light)" stroke="var(--kraft-ink)" strokeOpacity=".45" />
          <circle cx="10" cy="34" r="6" fill="var(--kraft-light)" stroke="var(--kraft-ink)" strokeOpacity=".45" />
          <path
            d={opened ? 'M10 10 C 1 18, 19 26, 6 42' : 'M10 10 C 16 14, 4 20, 10 24 C 16 28, 4 32, 10 34 L 10 10'}
            fill="none"
            stroke={opened ? 'var(--redpen)' : 'var(--kraft-ink)'}
            strokeOpacity=".75"
            strokeWidth="1"
          />
        </svg>

        <span className="min-w-0 flex-1">
          <span className="ink-hand block truncate text-[15px] leading-tight">
            封筒{kanjiNo(l.order)}
            <span className="mx-1 opacity-50">|</span>
            <span lang="ja">{first?.titleJa ?? l.titleJa}</span>
          </span>
          <span className="mt-0.5 block truncate text-[11px] opacity-75">{l.envelopeLabel.replace(/^封筒 \d+ · /, '')}</span>
        </span>

        {/* 邮票（齿孔边，颜色=首曲视角）+ 压在上面的圆形邮戳 */}
        <span className="relative mr-0.5 shrink-0" aria-hidden>
          <span
            className="grid h-[34px] w-[28px] place-items-center p-[3px]"
            style={{
              // 齿孔：外圈一排小圆孔，中央色块盖住其余孔
              background: 'radial-gradient(circle, transparent 1.1px, #fbf7ee 1.3px) -2px -2px / 4px 4px',
              filter: 'drop-shadow(0 1px 1px rgb(0 0 0 / 0.25))',
            }}
          >
            <span className="grid size-full place-items-center pt-2 font-serif text-[10px] leading-none text-abyss" style={{ background: stampColor }}>
              {String(first?.trackNumber ?? l.order).padStart(2, '0')}
            </span>
          </span>
          <span className="absolute -left-4 -top-3.5 grid size-[34px] -rotate-12 place-items-center rounded-full border border-dashed border-[var(--kraft-ink)]/55 text-center font-serif text-[6.5px] leading-[1.2] text-[var(--kraft-ink)]/80">
            <span>
              {POSTMARK_ISSUER}
              <br />
              <span className="text-[8px]">{season}</span>
            </span>
          </span>
        </span>
      </span>
    </motion.button>
  )
}
