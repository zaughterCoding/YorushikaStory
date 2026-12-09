// 「時空の書信」手机版：分段切换「书信与互文 / 旅程地图」，不再把三栏直接堆叠。
// 书信视图：意象胶囊筛选条（代替星图）+ 上下封切换条 + 单列信笺与互文卡片。
// 地图视图：撑满剩余高度的地图 + 时间轴；点按地标弹出摘要卡片，可一键回到书信视图阅读。
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, ChevronLeft, ChevronRight, MapPin, Monitor, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { IntertextEcho } from '../../components/letters/IntertextEcho'
import { LetterViewer } from '../../components/letters/LetterViewer'
import { NarrativeMap } from '../../components/map/NarrativeMap'
import { PerspectiveToggle } from '../../components/map/PerspectiveToggle'
import { Timeline } from '../../components/map/Timeline'
import { PERSPECTIVE_COLOR } from '../../components/map/geo'
import { letterById, letters, locationById, motifById, motifGraph, songById } from '../../data'
import { useArchiveStore } from '../../store/useArchiveStore'
import { mobileFillHeight, Pill, ScrollChips } from './shared'

type Segment = 'letters' | 'map'
const SEGMENT_H = 44 + 12 // 分段切换条 + 间距

/** 提及某意象相关曲目的书信 */
const lettersByMotif = (motifId: string) =>
  letters.filter((l) => l.relatedSongIds.some((id) => songById.get(id)?.motifIds.includes(motifId)))

export function MobileLetters() {
  const [segment, setSegment] = useState<Segment>('letters')
  // 地图首次切入时才挂载，之后保持挂载（隐藏），避免反复初始化 WebGL
  const [mapMounted, setMapMounted] = useState(false)

  const show = (s: Segment) => {
    setSegment(s)
    // 地图隐藏期间错过的镜头动画，由 NarrativeMap 在恢复可见时自行补上
    if (s === 'map') setMapMounted(true)
    window.scrollTo({ top: 0 })
  }

  return (
    <div>
      <div role="tablist" aria-label="书信页视图" className="grid h-11 grid-cols-2 gap-1 rounded-xl border border-veil/10 bg-deep/70 p-1 backdrop-blur">
        {(
          [
            ['letters', '📖 书信与互文'],
            ['map', '🗺️ 旅程地图'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={segment === id}
            onClick={() => show(id)}
            className={`rounded-lg text-sm transition ${segment === id ? 'bg-foam font-medium text-abyss shadow-sm' : 'text-mist active:text-foam'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-3">
        <div hidden={segment !== 'letters'}>
          <LettersSegment />
        </div>
        {mapMounted && (
          <div hidden={segment !== 'map'}>
            <MapSegment onRead={() => show('letters')} />
          </div>
        )}
      </div>
    </div>
  )
}

/* —————————————— 书信与互文 —————————————— */

function LettersSegment() {
  const activeLetterId = useArchiveStore((s) => s.activeLetterId)
  const selectedMotifId = useArchiveStore((s) => s.selectedMotifId)
  const selectLetter = useArchiveStore((s) => s.selectLetter)
  const topRef = useRef<HTMLDivElement>(null)

  // 意象筛选：上下封只在相关书信间切换
  const list = useMemo(() => (selectedMotifId ? lettersByMotif(selectedMotifId) : letters), [selectedMotifId])
  const pos = list.findIndex((l) => l.id === activeLetterId)
  const letter = letterById.get(activeLetterId)!

  const pickMotif = (id: string | null) => {
    useArchiveStore.setState({ selectedMotifId: id, hoveredMotifId: null })
    if (!id) return
    const hits = lettersByMotif(id)
    if (hits.length && !hits.some((l) => l.id === activeLetterId)) selectLetter(hits[0].id)
  }

  const step = (d: number) => {
    const base = pos < 0 ? (d > 0 ? -1 : list.length) : pos
    const next = list[base + d]
    if (next) selectLetter(next.id)
  }

  // 换信时，若信笺顶部已滚出视口，则滚回信笺开头
  useEffect(() => {
    const el = topRef.current
    if (el && el.getBoundingClientRect().top < 0) window.scrollTo({ top: el.offsetTop - 120, behavior: 'smooth' })
  }, [activeLetterId])

  const motif = selectedMotifId ? motifById.get(selectedMotifId) : null
  const c = PERSPECTIVE_COLOR[letter.author]

  return (
    <div>
      {/* 意象筛选条（代替桌面端星图） */}
      <ScrollChips>
        <Pill on={!selectedMotifId} onClick={() => pickMotif(null)}>
          全部
        </Pill>
        {motifGraph.nodes.map((m) => (
          <Pill key={m.id} on={selectedMotifId === m.id} onClick={() => pickMotif(selectedMotifId === m.id ? null : m.id)}>
            {m.labelJa}
          </Pill>
        ))}
      </ScrollChips>
      <AnimatePresence initial={false} mode="wait">
        {motif ? (
          <motion.p
            key={motif.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="mt-2 text-xs leading-relaxed text-foam/70"
          >
            <span className="font-serif text-amy">{motif.labelZh}</span> · {motif.descriptionZh}
            <span className="ml-1 text-mist">（{list.length} 篇相关）</span>
          </motion.p>
        ) : (
          <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="mt-2 flex items-center gap-1.5 text-[11px] text-mist/80">
            <Monitor className="size-3.5" /> 按意象筛选书信 · 桌面端可探索完整星图
          </motion.p>
        )}
      </AnimatePresence>

      {/* 上下封切换条：吸附在顶栏下方 */}
      <div ref={topRef} className="sticky top-[calc(52px+env(safe-area-inset-top))] z-20 -mx-4 mt-3 bg-abyss/85 px-4 py-2 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <button
            onClick={() => step(-1)}
            disabled={pos === 0}
            aria-label="上一封"
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-veil/10 bg-deep/70 text-foam/85 active:bg-veil/10 disabled:opacity-30"
          >
            <ChevronLeft className="size-5" />
          </button>
          <div className="min-w-0 flex-1 text-center">
            <p className="flex items-center justify-center gap-1.5 truncate font-serif text-sm text-foam">
              <span className="size-1.5 shrink-0 rounded-full" style={{ background: c }} />
              <span className="truncate">{letter.dateLabel}</span>
            </p>
            <p className="text-[11px] text-mist">
              {letter.author === 'amy' ? '艾米的信' : '艾尔玛日记'} · {pos >= 0 ? `${pos + 1} / ${list.length}` : `共 ${list.length} 篇`}
            </p>
          </div>
          <button
            onClick={() => step(1)}
            disabled={pos === list.length - 1}
            aria-label="下一封"
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-veil/10 bg-deep/70 text-foam/85 active:bg-veil/10 disabled:opacity-30"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>
      </div>

      {/* 单列：信笺 + 互文卡片（容器查询在窄屏下自动单列） */}
      <div className="@container mt-2">
        <LetterViewer />
        <IntertextEcho />
      </div>
    </div>
  )
}

/* —————————————— 旅程地图 —————————————— */

function MapSegment({ onRead }: { onRead: () => void }) {
  const activeLocationId = useArchiveStore((s) => s.activeLocationId)
  const activeLetterId = useArchiveStore((s) => s.activeLetterId)
  const focusNonce = useArchiveStore((s) => s.focusNonce)
  const selectLetter = useArchiveStore((s) => s.selectLetter)
  const [cardOpen, setCardOpen] = useState(false)
  const mountNonce = useRef(focusNonce)

  // 点按地标 / 拖动时间轴（焦点变化）后弹出摘要卡片；挂载时的焦点不算
  useEffect(() => {
    if (focusNonce !== mountNonce.current) setCardOpen(true)
  }, [focusNonce])

  const loc = activeLocationId ? locationById.get(activeLocationId) : null
  const cur = letterById.get(activeLetterId)
  const letter =
    loc && cur?.locationId === loc.id ? cur : loc ? letters.find((l) => l.locationId === loc.id) : cur?.locationId === null ? cur : undefined

  return (
    <div className="glass-panel relative overflow-hidden" style={{ height: mobileFillHeight(SEGMENT_H) }}>
      <NarrativeMap padding={{ top: 150, bottom: 120, left: 24, right: 60 }} />

      <div className="pointer-events-none absolute inset-x-3 top-3 pr-12">
        <AnimatePresence mode="wait">
          {cardOpen ? (
            <motion.div
              key={`${loc?.id ?? 'offmap'}-${letter?.id ?? ''}`}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="pointer-events-auto rounded-2xl border border-veil/10 bg-abyss/85 p-3.5 shadow-xl backdrop-blur-md"
            >
              <div className="flex items-start gap-2">
                <MapPin className="mt-0.5 size-4 shrink-0" style={{ color: letter ? PERSPECTIVE_COLOR[letter.author] : undefined }} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-serif text-[15px] font-semibold text-foam">{loc?.nameZh ?? '日本 · 关町'}</p>
                  <p className="truncate text-[11px] text-mist">{loc?.nameEn ?? '地图之外 · 旅程起点'}</p>
                </div>
                <button onClick={() => setCardOpen(false)} aria-label="关闭摘要" className="-m-1.5 grid size-9 shrink-0 place-items-center rounded-full text-mist active:bg-veil/10">
                  <X className="size-4" />
                </button>
              </div>
              {letter ? (
                <>
                  <p className="mt-2 text-xs text-mist">
                    {letter.author === 'amy' ? '艾米的信' : '艾尔玛日记'} · {letter.dateLabel}
                  </p>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-foam/75">{letter.summaryZh}</p>
                  <button
                    onClick={() => {
                      selectLetter(letter.id)
                      onRead()
                    }}
                    className="mt-3 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-foam text-sm font-medium text-abyss active:opacity-90"
                  >
                    阅读此地书信 <ArrowRight className="size-4" />
                  </button>
                </>
              ) : (
                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-foam/75">{loc?.significanceZh}（此地暂无书信）</p>
              )}
            </motion.div>
          ) : (
            <motion.div key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="pointer-events-auto flex flex-wrap items-center gap-2">
              <PerspectiveToggle />
              <span className="rounded-full bg-abyss/75 px-2.5 py-1 text-[11px] text-mist backdrop-blur">点按地标查看此地书信</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="absolute inset-x-2 bottom-2">
        <Timeline />
      </div>
    </div>
  )
}
