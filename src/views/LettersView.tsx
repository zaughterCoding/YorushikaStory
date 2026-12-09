// 「時空の書信」主视图：三栏响应式布局。
// 左：2.5D 叙事地图 + 时间轴；中：信笺 + 互文共鸣 + 文学溯源；右：意象星图（可收起，留出阅读空间）。
import { PanelRightClose, PanelRightOpen } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Panel } from '../components/layout/Panel'
import { IntertextEcho } from '../components/letters/IntertextEcho'
import { LetterViewer } from '../components/letters/LetterViewer'
import { LocationCard } from '../components/map/LocationCard'
import { NarrativeMap } from '../components/map/NarrativeMap'
import { PerspectiveToggle } from '../components/map/PerspectiveToggle'
import { Timeline } from '../components/map/Timeline'
import { MotifGraph } from '../components/motifs/MotifGraph'
import { MotifInfo } from '../components/motifs/MotifInfo'
import { useIsMobile } from '../hooks/useMediaQuery'
import { useArchiveStore } from '../store/useArchiveStore'
import { MobileLetters } from './mobile/MobileLetters'

const MOTIF_KEY = 'yorushika-motif-open'

function useMotifOpen() {
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(MOTIF_KEY) !== '0'
    } catch {
      return true
    }
  })
  const set = (v: boolean) => {
    setOpen(v)
    try {
      localStorage.setItem(MOTIF_KEY, v ? '1' : '0')
    } catch {
      /* ignore */
    }
  }
  return [open, set] as const
}

/** 手机（< md）使用分段切换的专属布局；md 起保持原三栏工作台 */
export function LettersView() {
  return useIsMobile() ? <MobileLetters /> : <DesktopLettersView />
}

function DesktopLettersView() {
  const [motifOpen, setMotifOpen] = useMotifOpen()
  return (
    <div
      className={`grid gap-5 transition-[grid-template-columns] duration-500 ease-out lg:h-full lg:gap-6 ${
        motifOpen
          ? 'lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)_minmax(240px,0.5fr)]'
          : 'lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1.15fr)_52px]'
      }`}
    >
      <MapColumn />
      <LetterColumn />
      {motifOpen ? <MotifColumn onCollapse={() => setMotifOpen(false)} /> : <MotifRail onExpand={() => setMotifOpen(true)} />}
    </div>
  )
}

function MapColumn() {
  return (
    <Panel
      title="旅程地图"
      subtitle="Journey Map"
      actions={<PerspectiveToggle />}
      className="h-[560px] lg:h-auto lg:min-h-0"
    >
      <NarrativeMap />
      <div className="pointer-events-none absolute left-3 top-3">
        <LocationCard />
      </div>
      <div className="absolute inset-x-3 bottom-3 sm:inset-x-4 sm:bottom-4">
        <Timeline />
      </div>
    </Panel>
  )
}

function LetterColumn() {
  const activeLetterId = useArchiveStore((s) => s.activeLetterId)
  const scrollRef = useRef<HTMLDivElement>(null)
  // 换信时回到顶部
  useEffect(() => {
    // 注意：新版浏览器的 scrollTo 返回 Promise，不能直接作为 effect 返回值
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [activeLetterId])

  return (
    <Panel title="书信与回响" subtitle="Letters & Echoes" bodyClassName="p-0" className="lg:min-h-0">
      <div ref={scrollRef} className="@container h-full overflow-y-auto px-5 pb-6 pt-2 sm:px-6">
        <LetterViewer />
        <IntertextEcho />
      </div>
    </Panel>
  )
}

function MotifColumn({ onCollapse }: { onCollapse: () => void }) {
  return (
    <Panel
      title="意象星图"
      subtitle="Motifs"
      actions={
        <button
          onClick={onCollapse}
          title="收起意象星图"
          aria-label="收起意象星图"
          className="grid size-7 shrink-0 place-items-center rounded-lg text-mist transition hover:bg-veil/[0.06] hover:text-foam"
        >
          <PanelRightClose className="size-4" />
        </button>
      }
      className="h-[620px] lg:h-auto lg:min-h-0"
      bodyClassName="flex flex-col"
    >
      <div className="relative min-h-0 flex-1">
        <MotifGraph />
      </div>
      <MotifInfo />
    </Panel>
  )
}

/** 收起后的细长侧栏：桌面端竖排标题，移动端一条横向按钮 */
function MotifRail({ onExpand }: { onExpand: () => void }) {
  return (
    <button
      onClick={onExpand}
      title="展开意象星图"
      aria-label="展开意象星图"
      className="glass-panel flex items-center justify-center gap-2 px-4 py-3 text-sm text-mist transition hover:text-foam lg:flex-col lg:justify-start lg:px-0 lg:py-5"
    >
      <PanelRightOpen className="size-4 shrink-0" />
      <span className="font-serif tracking-[0.3em] lg:[writing-mode:vertical-rl]">意象星图</span>
    </button>
  )
}
