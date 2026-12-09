// 「時空の書信」主视图：三栏响应式布局。
// 左：2.5D 叙事地图 + 时间轴；中：羊皮纸信笺 + 互文共鸣 + 文学溯源；右：意象星图。
import { useEffect, useRef } from 'react'
import { Panel } from '../components/layout/Panel'
import { IntertextEcho } from '../components/letters/IntertextEcho'
import { LetterViewer } from '../components/letters/LetterViewer'
import { LocationCard } from '../components/map/LocationCard'
import { NarrativeMap } from '../components/map/NarrativeMap'
import { PerspectiveToggle } from '../components/map/PerspectiveToggle'
import { Timeline } from '../components/map/Timeline'
import { MotifGraph } from '../components/motifs/MotifGraph'
import { MotifInfo } from '../components/motifs/MotifInfo'
import { useArchiveStore } from '../store/useArchiveStore'

export function LettersView() {
  return (
    <div className="grid gap-4 lg:h-full lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)_minmax(240px,0.5fr)] lg:gap-5">
      <MapColumn />
      <LetterColumn />
      <MotifColumn />
    </div>
  )
}

function MapColumn() {
  return (
    <Panel
      title="Interactive 2.5D visual narrative map & timeline"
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
    <Panel title="Deep intertextual comparative card & letter viewer" bodyClassName="p-0" className="lg:min-h-0">
      <div ref={scrollRef} className="@container h-full overflow-y-auto p-4 sm:p-5">
        <LetterViewer />
        <IntertextEcho />
      </div>
    </Panel>
  )
}

function MotifColumn() {
  return (
    <Panel
      title="Interactive context of concept tags / motif graph"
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
