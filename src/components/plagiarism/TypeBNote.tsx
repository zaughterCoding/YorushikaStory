// 彩蛋：聚焦 Side B《創作》时浮现的一张博物馆脚注卡——
// 2021 年 EP『創作』Type-B「CD の入っていない CD」：盒中没有光盘，缺席本身成了作品的一部分。
import { motion, useReducedMotion } from 'framer-motion'
import { usePlagActiveSongId } from '../../store/usePlagiarismStore'

const SOUSAKU_ID = 'song-sousaku-03'

export function TypeBNote({ className = '' }: { className?: string }) {
  const songId = usePlagActiveSongId()
  const reduce = useReducedMotion()
  if (songId !== SOUSAKU_ID) return null
  return (
    <motion.aside
      aria-label="TYPE-B · 留白注记"
      initial={reduce ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={`flex gap-3.5 rounded-xl border border-dashed border-side-b/45 bg-[#f6efe1]/80 px-4 py-3.5 text-left [[data-theme=dark]_&]:bg-[#2a2320]/60 ${className}`}
    >
      {/* 空的透明盒：铰链、托盘与一圈只剩虚线的光盘位置 */}
      <svg viewBox="0 0 48 48" className="mt-0.5 size-11 shrink-0 text-side-b" fill="none" stroke="currentColor" aria-hidden>
        <rect x="4" y="4" width="40" height="40" rx="2" strokeWidth="1.2" />
        <line x1="9" y1="4" x2="9" y2="44" strokeWidth="0.8" opacity="0.6" />
        <circle cx="26.5" cy="24" r="13" strokeWidth="0.9" strokeDasharray="2 2.6" opacity="0.7" />
        <circle cx="26.5" cy="24" r="3.2" strokeWidth="0.9" />
      </svg>
      <div className="min-w-0">
        <p className="font-mono text-[10px] tracking-[0.28em] text-side-b">TYPE-B · 留白注记</p>
        <p lang="ja" className="mt-1 font-serif text-[14px] text-foam/90">
          「CD の入っていない CD」
        </p>
        <p className="mt-1.5 text-[12px] leading-relaxed text-foam/65">
          2021 年 EP『創作』的 Type-B 实体版，盒中没有放入光盘——只留下一只空着的托盘。同名纯音乐在这里化成一个问题：沉默与缺席，是否本身也属于创作？
        </p>
      </div>
    </motion.aside>
  )
}
