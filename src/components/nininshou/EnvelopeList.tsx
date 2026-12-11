// 書簡・封筒目錄：素净米白面板上叠放一列牛皮纸茶封筒（棕褐单色邮票 + 半透明邮戳 + 手写序号）。
// 选中的信封纵向展开：倒三角折盖（V-fold）与折痕阴影、拉线纸扣，左下「少年より」、右下「先生宛」油墨字。
import { motion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { NININ_ACTS, NININ_ACT_LABEL, nininLetters, nininSongById } from '../../data'
import { useNininStore, type NininActFilter } from '../../store/useNininStore'
import type { Correspondence } from '../../types'

/** 邮戳上的发行字样（故事世界观里的「书简邮便」） */
export const POSTMARK_ISSUER = '書簡郵便 2026'

const KANJI_DIGIT = '〇一二三四五六七八九'
/** 01 → 〇一，14 → 一四 */
export const kanjiNo = (n: number) =>
  String(n)
    .padStart(2, '0')
    .split('')
    .map((d) => KANJI_DIGIT[Number(d)])
    .join('')

/** 幕次筛选：极简浅色小字标签，选中项只多一道朱线 */
export function ActFilterBar() {
  const actFilter = useNininStore((s) => s.actFilter)
  const setActFilter = useNininStore((s) => s.setActFilter)
  const options: { id: NininActFilter; label: string }[] = [
    { id: 'all', label: `全部 ${nininLetters.length}` },
    ...NININ_ACTS.map((a) => ({ id: a, label: `第${NININ_ACT_LABEL[a].no}幕` })),
  ]
  return (
    <div role="radiogroup" aria-label="幕次筛选" className="flex flex-wrap gap-x-3 gap-y-1">
      {options.map((o) => {
        const on = actFilter === o.id
        return (
          <button
            key={o.id}
            role="radio"
            aria-checked={on}
            onClick={() => setActFilter(o.id)}
            className={`border-b py-0.5 text-[11px] tracking-wider transition ${
              on ? 'border-[var(--redpen)]/70 text-foam' : 'border-transparent text-mist/80 hover:text-foam'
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
  // 从呼应芯片 / 意象 / 导览切换书简时，把展开的信封滚进视野（仅在目次自身的滚动容器内）
  useEffect(() => {
    const el = rootRef.current?.querySelector<HTMLElement>('[aria-current="true"]')
    const scroller = el?.closest<HTMLElement>('[data-envelope-scroller]')
    if (!el || !scroller) return
    const a = el.getBoundingClientRect()
    const b = scroller.getBoundingClientRect()
    if (a.top < b.top + 110 || a.bottom > b.bottom) scroller.scrollBy({ top: a.top - b.top - b.height / 3, behavior: 'smooth' })
  }, [activeId, actFilter])
  return (
    <div ref={rootRef} className="space-y-2">
      {acts.map((act) => (
        <section key={act} aria-label={`第 ${NININ_ACT_LABEL[act].no} 幕`}>
          {/* 幕次只留给读屏：信封像一叠真正叠放的信件那样连贯排列 */}
          <h3 className="sr-only">
            第{NININ_ACT_LABEL[act].no}幕 {NININ_ACT_LABEL[act].zh}
          </h3>
          <ul className="space-y-2">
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

const CLOSED_H = 78
const OPEN_H = 178

function KraftEnvelope({ letter: l, opened, onClick }: { letter: Correspondence; opened: boolean; onClick: () => void }) {
  const first = nininSongById.get(l.relatedSongIds[0])
  const season = l.postmarkLabel.split(' / ')[0]
  const title = first?.titleJa ?? l.titleJa
  const subtitle = l.envelopeLabel.replace(/^封筒 \d+ · /, '')
  return (
    <motion.button
      onClick={onClick}
      aria-current={opened ? 'true' : undefined}
      aria-label={`封筒${kanjiNo(l.order)}：${l.titleZh}`}
      title={`封筒${kanjiNo(l.order)}｜${title}\n${subtitle}`}
      initial={false}
      animate={opened ? { height: OPEN_H, rotate: -1.2, scale: 1.025 } : { height: CLOSED_H, rotate: 0, scale: 1 }}
      whileHover={opened ? undefined : { y: -2 }}
      transition={{ type: 'spring', stiffness: 260, damping: 28 }}
      className={`kraft paper-crease relative block w-full overflow-hidden rounded-[3px] text-left transition-shadow ${
        opened
          ? 'z-[1] shadow-[0_22px_36px_-18px_var(--kraft-shadow),0_4px_10px_-4px_var(--kraft-shadow)]'
          : 'shadow-[0_1px_0_rgb(255_255_255/0.35)_inset,0_6px_14px_-10px_var(--kraft-shadow)]'
      }`}
    >
      {/* 信封背面的接缝：合上时只是两道淡淡的斜缝；展开时是倒三角折盖 + 下方两片折页的折痕阴影 */}
      <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
        <defs>
          <linearGradient id={`flap-${l.id}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--kraft-deep)" />
            <stop offset="1" stopColor="color-mix(in oklab, var(--kraft-deep) 86%, black)" />
          </linearGradient>
        </defs>
        {/* 下方左右折页的斜折痕 */}
        <motion.g initial={false} animate={{ opacity: opened ? 1 : 0 }} transition={{ duration: 0.35 }}>
          <path d="M0 100 L 45 62" stroke="rgb(60 40 20 / 0.28)" strokeWidth="0.6" vectorEffect="non-scaling-stroke" fill="none" />
          <path d="M100 100 L 55 62" stroke="rgb(60 40 20 / 0.28)" strokeWidth="0.6" vectorEffect="non-scaling-stroke" fill="none" />
          <path d="M0 100 L 45 62 L 55 62 L 100 100 Z" fill="rgb(255 255 255 / 0.06)" />
        </motion.g>
        {/* 倒三角折盖：展开时从上缘压下到信封中部 */}
        <motion.path
          initial={false}
          animate={{ d: opened ? 'M0 0 L 100 0 L 50 64 Z' : 'M0 0 L 100 0 L 50 22 Z' }}
          transition={{ type: 'spring', stiffness: 200, damping: 26 }}
          fill={`url(#flap-${l.id})`}
          fillOpacity={opened ? 0.95 : 0.35}
          style={{ filter: opened ? 'drop-shadow(0 3px 2px rgb(60 40 20 / 0.3))' : undefined }}
        />
      </svg>

      {/* 标题行：手写序号 + 首曲 */}
      {/* 按钮默认把内容垂直居中；标题行固定贴在信封上缘 */}
      {/* 序号固定不缩，曲名独占剩余宽度并允许折成两行，长日文曲名不再被截成「早朝、…」 */}
      <span className="absolute inset-x-0 top-0 z-[2] flex items-start gap-2 pl-3.5 pr-3 pt-2.5">
        <span className="min-w-0 flex-1">
          <span className="ink-hand flex items-baseline text-[15px] leading-[1.2] tracking-[0.02em]">
            <span className="shrink-0 whitespace-nowrap">
              封筒{kanjiNo(l.order)}
              <span className="mx-1 opacity-45">|</span>
            </span>
            <span lang="ja" className="line-clamp-2 min-w-0 break-words">
              {title}
            </span>
          </span>
          <span className="mt-0.5 block truncate text-[11px] opacity-70">{subtitle}</span>
        </span>
        <StampWithPostmark track={first?.trackNumber ?? l.order} season={season} />
      </span>

      {/* 展开态：V 尖处的纸扣 + 拉线，左下「少年より」、右下「先生宛」 */}
      {opened && (
        <>
          <motion.svg
            aria-hidden
            viewBox="0 0 40 60"
            className="absolute left-1/2 top-[52%] z-[2] h-[60px] w-10 -translate-x-1/2 -translate-y-1/2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
          >
            <path d="M20 22 C 6 30, 32 40, 14 58" fill="none" stroke="var(--kraft-ink)" strokeOpacity=".55" strokeWidth="1" />
            <circle cx="20" cy="22" r="7" fill="var(--kraft-light)" stroke="var(--kraft-ink)" strokeOpacity=".4" />
            <circle cx="20" cy="22" r="1.6" fill="var(--kraft-ink)" fillOpacity=".45" />
          </motion.svg>
          <motion.span
            className="absolute bottom-3 left-4 z-[2] ink-hand text-[17px] tracking-wider opacity-75 [text-shadow:0_0_0.6px_currentColor]"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 0.75, y: 0 }}
            transition={{ delay: 0.25 }}
          >
            少年より
          </motion.span>
          <motion.span
            className="absolute bottom-3 right-4 z-[2] ink-hand text-[17px] tracking-wider opacity-75 [text-shadow:0_0_0.6px_currentColor]"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 0.75, y: 0 }}
            transition={{ delay: 0.32 }}
          >
            先生宛
          </motion.span>
        </>
      )}
    </motion.button>
  )
}

/** 棕褐单色复古邮票 + 压在左下的半透明圆形邮戳（带波浪消印线） */
function StampWithPostmark({ track, season }: { track: number; season: string }) {
  return (
    <span className="relative mt-0.5 shrink-0" aria-hidden>
      <span className="sepia-stamp grid h-[40px] w-[33px] p-[3px]">
        <span className="relative grid size-full place-items-center overflow-hidden bg-[#9a7a55] text-[#f3ead8]">
          <svg viewBox="0 0 26 32" className="absolute inset-0 size-full opacity-55">
            <rect x="2" y="2" width="22" height="28" fill="none" stroke="currentColor" strokeWidth=".6" />
            <circle cx="13" cy="14" r="7" fill="none" stroke="currentColor" strokeWidth=".7" />
            <path d="M7 14 Q 13 8, 19 14 Q 13 20, 7 14" fill="none" stroke="currentColor" strokeWidth=".5" />
          </svg>
          <span className="relative mt-4 font-serif text-[9px] leading-none">{String(track).padStart(2, '0')}</span>
        </span>
      </span>
      <svg viewBox="0 0 74 44" className="absolute -bottom-3 -left-9 h-[44px] w-[74px] -rotate-6 text-[var(--kraft-ink)] opacity-50">
        <path d="M0 12 q 5 -4 10 0 t 10 0 t 10 0 M0 20 q 5 -4 10 0 t 10 0 t 10 0 M0 28 q 5 -4 10 0 t 10 0 t 10 0" fill="none" stroke="currentColor" strokeWidth=".9" />
        <circle cx="52" cy="22" r="19" fill="none" stroke="currentColor" strokeWidth="1" />
        <circle cx="52" cy="22" r="15" fill="none" stroke="currentColor" strokeWidth=".5" />
        <text x="52" y="17" textAnchor="middle" fontSize="6.4" fill="currentColor" fontFamily="serif">
          {POSTMARK_ISSUER.split(' ')[0]}
        </text>
        <text x="52" y="25" textAnchor="middle" fontSize="7.5" fill="currentColor" fontFamily="serif">
          {POSTMARK_ISSUER.split(' ')[1]}
        </text>
        <text x="52" y="32" textAnchor="middle" fontSize="5.4" fill="currentColor" fontFamily="serif">
          {season}
        </text>
      </svg>
    </span>
  )
}
