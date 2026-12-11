// 全宇宙意象星图（首页）：六间展厅为六条年代轨道，跨篇章母题逐行排布——
// 每个母题独占一行，标签与星点天然不重叠；选中 / 悬停的母题以发光贝塞尔轨迹串起它出现过的每个年代。
// 右侧（手机端为下方）「流变档案」按年代列出该母题在每间展厅里的释义与曲目。
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowUpRight, Pause, Play } from 'lucide-react'
import { useState } from 'react'
import { DEFAULT_UNIVERSE_MOTIF_ID, globalCrossArcMotifs, universeArcs, type GlobalMotif } from '../../data/globalMotifs'
import { usePlayerStore, togglePlaySong } from '../../store/usePlayerStore'
import { jumpToMotif, jumpToSong } from '../../utils/navigateToItem'
import { useArcAccent } from '../layout/ArcSwitcher'

type Filter = 'core' | 'all'

const CORE_MIN_ARCS = 3
/** SVG 叠层的坐标系：每列 100 单位、每行 100 单位（preserveAspectRatio="none" 拉伸到实际尺寸） */
const COL = 100
const ROW = 100
const colX = (i: number) => (i + 0.5) * COL

const CORE = globalCrossArcMotifs.filter((m) => m.arcCount >= CORE_MIN_ARCS)

/** 相邻两次出现之间画一段向上拱起的三次贝塞尔；跨度越大拱得越高 */
function trajectory(cols: number[], row: number) {
  const y = (row + 0.5) * ROW
  if (cols.length === 0) return ''
  let d = `M ${colX(cols[0])} ${y}`
  for (let k = 1; k < cols.length; k++) {
    const x0 = colX(cols[k - 1])
    const x1 = colX(cols[k])
    const bow = Math.min(30 + 18 * (cols[k] - cols[k - 1]), 95)
    const dx = (x1 - x0) * 0.32
    d += ` C ${x0 + dx} ${y - bow} ${x1 - dx} ${y - bow} ${x1} ${y}`
  }
  return d
}

export function UniverseConstellation() {
  const accentOf = useArcAccent()
  const reduce = useReducedMotion()
  const [filter, setFilter] = useState<Filter>('core')
  const [selectedId, setSelectedId] = useState(DEFAULT_UNIVERSE_MOTIF_ID)
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const list = filter === 'core' ? CORE : globalCrossArcMotifs
  const selected = list.find((m) => m.id === selectedId) ?? list[0]
  const activeId = hoveredId ?? selected?.id ?? null
  const activeRow = list.findIndex((m) => m.id === activeId)

  const arcColors = universeArcs.map((a) => accentOf(a))
  const colsOf = (m: GlobalMotif) => m.appearances.map((ap) => universeArcs.findIndex((a) => a.id === ap.arcId))

  return (
    <section id="universe-constellation" aria-labelledby="universe-constellation-title" className="scroll-mt-6 pt-16 lg:pt-24">
      {/* 标题区 */}
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.32em] text-mist">
            <span className="h-px w-8 bg-mist/50" aria-hidden />
            Constellation · 2017–2026
          </p>
          <h2 id="universe-constellation-title" className="mt-4 font-serif text-[28px] font-medium tracking-[0.06em] text-foam sm:text-4xl">
            全宇宙意象星图
          </h2>
          <p className="mt-3 text-[14px] leading-[1.9] text-foam/70">
            夏天、月光、音乐与失去——n-buna 的母题在六间展厅之间反复回响。每一行是一个跨篇章意象，点选它，看它如何在九年间改变含义。
          </p>
        </div>
        <div role="group" aria-label="母题筛选" className="inline-flex shrink-0 self-start rounded-full border border-veil/15 p-0.5 text-[12px] md:self-auto">
          {(
            [
              ['core', `跨 ${CORE_MIN_ARCS}+ 篇章核心`, CORE.length],
              ['all', '全部跨篇章母题', globalCrossArcMotifs.length],
            ] as const
          ).map(([key, label, n]) => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
              className={`rounded-full px-3.5 py-1.5 transition-colors ${filter === key ? 'bg-foam text-deep' : 'text-mist hover:text-foam'}`}
            >
              {label}
              <span className="ml-1.5 font-mono text-[10.5px] opacity-70">{n}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:gap-8">
        {/* 星图 */}
        <div className="rounded-2xl border border-veil/10 bg-deep/60 p-3 sm:p-5 [--lw:6.25rem] sm:[--lw:9rem] [[data-theme=dark]_&]:bg-deep/40">
          {/* 六条年代轨道的表头 */}
          <div className="grid grid-cols-[var(--lw)_repeat(6,minmax(0,1fr))] border-b border-veil/10 pb-3">
            <span className="self-end font-mono text-[10px] uppercase tracking-[0.2em] text-mist">Motif</span>
            {universeArcs.map((a, i) => (
              <div key={a.id} className="flex flex-col items-center gap-1 text-center" title={`${a.titleJa}（${a.titleZh}）`}>
                <span className="size-2 rounded-full" style={{ background: arcColors[i], boxShadow: `0 0 8px ${arcColors[i]}` }} aria-hidden />
                <span className="font-mono text-[11px] tracking-wider text-foam/85">{String(a.partNumber).padStart(2, '0')}</span>
                <span className="hidden font-mono text-[9.5px] leading-tight text-mist sm:block">{a.years}</span>
              </div>
            ))}
          </div>

          {/* 母题行 + 轨迹叠层 */}
          <div className="relative" onMouseLeave={() => setHoveredId(null)}>
            <svg
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-[var(--lw)] h-full w-[calc(100%-var(--lw))] overflow-visible"
              viewBox={`0 0 ${COL * 6} ${Math.max(list.length, 1) * ROW}`}
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="universe-trail" gradientUnits="userSpaceOnUse" x1={colX(0)} x2={colX(5)} y1="0" y2="0">
                  {arcColors.map((c, i) => (
                    <stop key={i} offset={i / 5} stopColor={c} />
                  ))}
                </linearGradient>
              </defs>
              {/* 年代轨道竖线 */}
              {universeArcs.map((a, i) => (
                <line key={a.id} x1={colX(i)} x2={colX(i)} y1={0} y2={list.length * ROW} className="stroke-veil/10" strokeWidth={1} vectorEffect="non-scaling-stroke" />
              ))}
              {/* 每个母题的淡色连线 */}
              {list.map((m, r) => {
                const cols = colsOf(m)
                const y = (r + 0.5) * ROW
                return (
                  <line
                    key={m.id}
                    x1={colX(cols[0])}
                    x2={colX(cols[cols.length - 1])}
                    y1={y}
                    y2={y}
                    className="stroke-veil/15"
                    strokeWidth={1}
                    strokeDasharray="2 4"
                    vectorEffect="non-scaling-stroke"
                  />
                )
              })}
              {/* 选中 / 悬停母题的发光轨迹 */}
              {activeRow >= 0 && (
                <g key={`${activeId}-${filter}`}>
                  <motion.path
                    d={trajectory(colsOf(list[activeRow]), activeRow)}
                    fill="none"
                    stroke="url(#universe-trail)"
                    strokeWidth={7}
                    strokeOpacity={0.22}
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    initial={reduce ? false : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  />
                  <motion.path
                    d={trajectory(colsOf(list[activeRow]), activeRow)}
                    fill="none"
                    stroke="url(#universe-trail)"
                    strokeWidth={1.75}
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                    initial={reduce ? false : { pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  />
                </g>
              )}
            </svg>

            <ul className="relative">
              {list.map((m) => {
                const active = m.id === activeId
                const isSelected = m.id === selected?.id
                const byArc = new Map(m.appearances.map((ap) => [ap.arcId, ap]))
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      aria-label={`${m.labelJa}（${m.labelZh}）· 跨越 ${m.arcCount} 间展厅 · ${m.totalSongs} 曲`}
                      onClick={() => setSelectedId(m.id)}
                      onMouseEnter={() => setHoveredId(m.id)}
                      onFocus={() => setHoveredId(m.id)}
                      onBlur={() => setHoveredId(null)}
                      className={`grid h-9 w-full grid-cols-[var(--lw)_repeat(6,minmax(0,1fr))] items-center rounded-md text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foam/40 ${isSelected ? 'bg-foam/[0.06]' : 'hover:bg-foam/[0.035]'}`}
                    >
                      <span className="flex min-w-0 items-baseline gap-1.5 pl-1.5 pr-2">
                        <span lang="ja" className={`truncate font-serif text-[13.5px] transition-colors ${active ? 'text-foam' : 'text-foam/70'}`}>
                          {m.labelJa}
                        </span>
                        <span className={`truncate text-[10.5px] ${active ? 'text-foam/75' : 'text-mist'}`}>{m.labelZh}</span>
                      </span>
                      {universeArcs.map((a, i) => {
                        const ap = byArc.get(a.id)
                        if (!ap) {
                          return (
                            <span key={a.id} className="flex justify-center" aria-hidden>
                              <span className="size-[3px] rounded-full bg-veil/25" />
                            </span>
                          )
                        }
                        const size = ap.songs.length === 0 ? 7 : Math.min(7 + ap.songs.length * 1.5, 16)
                        return (
                          <span key={a.id} className="flex justify-center" aria-hidden>
                            <span
                              className="rounded-full transition-[opacity,box-shadow] duration-300"
                              style={{
                                width: size,
                                height: size,
                                background: ap.songs.length === 0 ? 'transparent' : arcColors[i],
                                border: `1.5px solid ${arcColors[i]}`,
                                opacity: active ? 1 : 0.5,
                                boxShadow: active ? `0 0 12px ${arcColors[i]}` : 'none',
                              }}
                            />
                          </span>
                        )
                      })}
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>

          <p className="mt-3 border-t border-veil/10 pt-3 text-[11px] leading-relaxed text-mist">
            星点大小对应该展厅中关联的曲目数；空心星点表示仅见于意象图谱的母题。
          </p>
        </div>

        {/* 流变档案 */}
        {selected && <Dossier motif={selected} arcColors={arcColors} />}
      </div>
    </section>
  )
}

function Dossier({ motif, arcColors }: { motif: GlobalMotif; arcColors: string[] }) {
  const loadedSongId = usePlayerStore((s) => s.loadedSongId)
  const playing = usePlayerStore((s) => s.playing)
  const colorOf = (arcId: string) => arcColors[universeArcs.findIndex((a) => a.id === arcId)]

  return (
    <aside
      aria-label="意象流变档案"
      className="rounded-2xl border border-veil/10 bg-deep/60 p-5 sm:p-6 lg:sticky lg:top-6 lg:max-h-[calc(100vh-3rem)] lg:self-start lg:overflow-y-auto [[data-theme=dark]_&]:bg-deep/40"
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={motif.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.25 }}
        >
          <p className="font-mono text-[10.5px] uppercase tracking-[0.28em] text-mist">Evolution Dossier · 流变档案</p>
          <div className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 lang="ja" className="font-serif text-[30px] font-medium leading-tight tracking-wide text-foam">
              {motif.labelJa}
            </h3>
            <span className="text-[15px] text-foam/70">{motif.labelZh}</span>
          </div>
          <p className="mt-3 inline-flex rounded-full border border-veil/15 px-3 py-1 font-mono text-[11px] tracking-wider text-foam/80">
            跨越 {motif.arcCount} 间展厅 · {motif.totalSongs} 曲
          </p>

          <ol className="relative mt-6 space-y-6 border-l border-veil/15 pl-5">
            {motif.appearances.map((ap) => {
              const color = colorOf(ap.arcId)
              return (
                <li key={ap.arcId} className="relative" style={{ '--arc': color } as React.CSSProperties}>
                  <span
                    aria-hidden
                    className="absolute top-1.5 -left-[25px] size-2.5 rounded-full bg-[var(--arc)] ring-4 ring-deep"
                    style={{ boxShadow: `0 0 10px ${color}` }}
                  />
                  <button
                    type="button"
                    onClick={() => jumpToMotif(ap.arcId, motif.id)}
                    className="group inline-flex items-center gap-2 text-left"
                    aria-label={`前往 Part ${ap.arcPart} ${ap.arcTitleZh} 的意象星图并选中「${motif.labelZh}」`}
                  >
                    <span className="font-mono text-[11px] tracking-[0.18em] text-[var(--arc)]">PART {String(ap.arcPart).padStart(2, '0')}</span>
                    <span className="text-[13.5px] font-medium text-foam group-hover:underline group-hover:underline-offset-4">{ap.arcTitleZh}</span>
                    <span className="font-mono text-[10.5px] text-mist">{ap.years}</span>
                    <ArrowUpRight className="size-3.5 text-mist transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--arc)]" />
                  </button>
                  <p className="mt-1.5 text-[13px] leading-[1.85] text-foam/70">{ap.descriptionZh}</p>
                  {ap.songs.length > 0 ? (
                    <ul className="mt-2.5 flex flex-wrap gap-1.5">
                      {ap.songs.map((s) => {
                        const isPlaying = loadedSongId === s.id && playing
                        return (
                          <li key={s.id} className="inline-flex items-stretch overflow-hidden rounded-full border border-[var(--arc)]/35 text-[12px]">
                            <button
                              type="button"
                              onClick={() => togglePlaySong(s.id)}
                              aria-label={`${isPlaying ? '暂停' : '播放'}「${s.titleJa}」`}
                              className="flex items-center pl-2 pr-1 text-[var(--arc)] transition-colors hover:bg-[var(--arc)]/15"
                            >
                              {isPlaying ? <Pause className="size-3" /> : <Play className="size-3" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => jumpToSong(s.id)}
                              title={s.titleZh}
                              className="py-0.5 pl-1 pr-2.5 text-foam/85 transition-colors hover:bg-[var(--arc)]/15 hover:text-foam"
                            >
                              <span lang="ja">{s.titleJa}</span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  ) : (
                    <p className="mt-2 text-[11.5px] text-mist">本展厅以意象图谱收录，暂无直接关联曲目。</p>
                  )}
                </li>
              )
            })}
          </ol>
        </motion.div>
      </AnimatePresence>
    </aside>
  )
}
