// 叙事时间轴：16 篇书信/日记为刻度，左段艾米（暖金）右段艾尔玛（青）。
// 与 Store 双向绑定：拖动 → 选中书信 → 地图 flyTo；地图点选地点 → Store 更新 → 滑块跟随。
import { motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import { letters, locationById, songById } from '../../data'
import { selectFocusedMotifId, selectTimelineIndex, useArchiveStore } from '../../store/useArchiveStore'
import { alpha } from '../../theme'
import { PERSPECTIVE_COLOR } from './geo'

const N = letters.length
const pct = (i: number) => (i / (N - 1)) * 100
/** 艾米最后一篇与艾尔玛第一篇之间的分界（木箱寄出 → 一年后） */
const SPLIT = letters.findIndex((l) => l.author === 'elma')
const AUTOPLAY_MS = 4200

export function Timeline() {
  const index = useArchiveStore(selectTimelineIndex)
  const perspective = useArchiveStore((s) => s.perspective)
  const setTimelineIndex = useArchiveStore((s) => s.setTimelineIndex)
  const stepTimeline = useArchiveStore((s) => s.stepTimeline)
  const focusedMotifId = useArchiveStore(selectFocusedMotifId)
  const [playing, setPlaying] = useState(false)
  /** 全局意象高亮：提及该意象相关曲目的书信 */
  const motifHit = (songIds: string[]) =>
    !!focusedMotifId && songIds.some((id) => songById.get(id)?.motifIds.includes(focusedMotifId))

  const letter = letters[index]
  const color = PERSPECTIVE_COLOR[letter.author]
  const place = letter.locationId ? locationById.get(letter.locationId)?.nameZh : '日本 · 关町（地图外）'

  useEffect(() => {
    if (!playing) return
    if (index >= N - 1) return setPlaying(false)
    const t = window.setTimeout(() => stepTimeline(1), AUTOPLAY_MS)
    return () => window.clearTimeout(t)
  }, [playing, index, stepTimeline])

  return (
    <div className="@container rounded-xl border border-veil/10 bg-abyss/75 px-4 pb-3 pt-2.5 shadow-lg backdrop-blur-md sm:px-5">
      {/* 标题行：两端的视角标签按面板自身宽度（容器查询）让位，中间的日期 / 地点永远优先占满剩余空间 */}
      <div className="flex items-center gap-3 text-sm">
        <span className="hidden min-w-0 max-w-[11rem] shrink-[4] truncate whitespace-nowrap text-amy @3xl:block">春—夏 · Amy's Letters</span>
        <div className="flex min-w-0 flex-1 items-center justify-center gap-1">
          <IconBtn label="上一篇" onClick={() => stepTimeline(-1)} disabled={index === 0}>
            <ChevronLeft className="size-4" />
          </IconBtn>
          <IconBtn label={playing ? '暂停' : '自动播放'} onClick={() => setPlaying((p) => !p)}>
            {playing ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
          </IconBtn>
          <IconBtn label="下一篇" onClick={() => stepTimeline(1)} disabled={index === N - 1}>
            <ChevronRight className="size-4" />
          </IconBtn>
          <motion.p
            key={letter.id}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="ml-2 flex min-w-[7.5rem] items-baseline overflow-hidden whitespace-nowrap"
            title={`${letter.dateLabel} · ${place}`}
          >
            {/* 日期不参与收缩（只在极窄时整体截断），地点先让位 */}
            <span className="max-w-full shrink-0 truncate" style={{ color }}>
              {letter.dateLabel}
            </span>
            <span className="min-w-0 truncate text-mist">&nbsp;· {place}</span>
          </motion.p>
        </div>
        <span className="hidden min-w-0 max-w-[11rem] shrink-[4] truncate whitespace-nowrap text-right text-elma @3xl:block">翌年夏 · Elma's Diary</span>
      </div>

      {/* 轨道 */}
      <div className="relative mt-2.5 h-6">
        <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-veil/10" />
        {/* 已推进部分：从金到青的渐变 */}
        <motion.div
          className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full"
          style={{
            background: `linear-gradient(90deg, ${PERSPECTIVE_COLOR.amy} ${pct(SPLIT - 1)}%, ${PERSPECTIVE_COLOR.elma} ${pct(SPLIT)}%)`,
          }}
          initial={false}
          animate={{ clipPath: `inset(0 ${100 - pct(index)}% 0 0)` }}
          transition={{ type: 'spring', stiffness: 160, damping: 26 }}
        />
        {/* 木箱分界 */}
        <div
          className="absolute top-0 h-full w-px bg-veil/25"
          style={{ left: `${(pct(SPLIT - 1) + pct(SPLIT)) / 2}%` }}
          title="木箱寄出 → 一年后"
        />
        {/* 刻度 */}
        {letters.map((l, i) => {
          const dim = perspective !== 'both' && perspective !== l.author
          const hit = motifHit(l.relatedSongIds)
          return (
            <span
              key={l.id}
              className="absolute top-1/2 size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full transition-all"
              style={{
                left: `${pct(i)}%`,
                background: i <= index ? PERSPECTIVE_COLOR[l.author] : alpha('var(--color-veil)', 0.22),
                opacity: dim ? 0.3 : 1,
                boxShadow: hit ? `0 0 0 3px var(--color-deep), 0 0 0 4.5px var(--color-accent), 0 0 10px 3px ${alpha('var(--color-accent)', 0.6)}` : undefined,
              }}
            />
          )
        })}
        {/* 滑块 */}
        <motion.span
          className="pointer-events-none absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white"
          style={{ background: color, boxShadow: `0 0 0 4px ${alpha(color, 0.2)}, 0 0 16px 2px ${alpha(color, 0.7)}` }}
          initial={false}
          animate={{ left: `${pct(index)}%` }}
          transition={{ type: 'spring', stiffness: 160, damping: 26 }}
        />
        {/* 原生 range：负责拖动与键盘无障碍，视觉透明 */}
        <input
          type="range"
          min={0}
          max={N - 1}
          step={1}
          value={index}
          onChange={(e) => {
            setPlaying(false)
            setTimelineIndex(Number(e.target.value))
          }}
          aria-label="叙事时间轴"
          aria-valuetext={`${letter.dateLabel}：${letter.titleZh}`}
          className="absolute -inset-x-2 inset-y-0 w-[calc(100%+1rem)] cursor-pointer opacity-0"
        />
      </div>
    </div>
  )
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      className="grid size-7 shrink-0 place-items-center rounded-md text-foam/70 transition hover:bg-veil/10 hover:text-foam disabled:opacity-30"
    >
      {children}
    </button>
  )
}
