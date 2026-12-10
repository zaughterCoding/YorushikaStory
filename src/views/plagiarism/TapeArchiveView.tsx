// 「磁带与档案」桌面三栏：左 卡带机 + 时代轴；中 文库本阅读卡 + 证物区；右 意象星图（可折叠）。
import { PanelRightClose, PanelRightOpen } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Panel } from '../../components/layout/Panel'
import { CassetteDeck } from '../../components/plagiarism/CassetteDeck'
import { EraAxis } from '../../components/plagiarism/EraAxis'
import { EvidenceList, useChapterEvidence } from '../../components/plagiarism/EvidenceList'
import { NovelReader } from '../../components/plagiarism/NovelReader'
import { PlagMotifGraph, PlagMotifInfo } from '../../components/plagiarism/PlagMotifPanel'
import { useIsMobile } from '../../hooks/useMediaQuery'
import { usePlagiarismStore } from '../../store/usePlagiarismStore'
import { MobileTape } from './MobileTape'

/** 手机（< md）使用单屏切换布局；md 起为三栏工作台 */
export function TapeArchiveView() {
  return useIsMobile() ? <MobileTape /> : <DesktopTapeArchive />
}

function DesktopTapeArchive() {
  const motifOpen = usePlagiarismStore((s) => s.motifOpen)
  const setMotifOpen = usePlagiarismStore((s) => s.setMotifOpen)
  return (
    <div
      className={`grid gap-5 transition-[grid-template-columns] duration-500 ease-out lg:h-full lg:gap-6 ${
        motifOpen
          ? 'lg:grid-cols-[minmax(300px,0.85fr)_minmax(0,1.35fr)_minmax(240px,0.6fr)]'
          : 'lg:grid-cols-[minmax(320px,0.9fr)_minmax(0,1.6fr)_52px]'
      }`}
    >
      <DeckColumn />
      <ArchiveColumn />
      {motifOpen ? <MotifColumn onCollapse={() => setMotifOpen(false)} /> : <MotifRail onExpand={() => setMotifOpen(true)} />}
    </div>
  )
}

function DeckColumn() {
  return (
    <Panel title="双面卡带机" subtitle="Cassette Deck" className="lg:min-h-0" bodyClassName="flex flex-col">
      <div className="px-5 pb-4 pt-1">
        <CassetteDeck />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto border-t border-veil/10 px-3 py-3">
        <p className="mb-2 px-2 text-[11px] tracking-[0.25em] text-mist">时代刻度 · 章节目录</p>
        <EraAxis />
      </div>
    </Panel>
  )
}

function ArchiveColumn() {
  const chapterId = usePlagiarismStore((s) => s.activeChapterId)
  const { list } = useChapterEvidence()
  const scrollRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }, [chapterId])
  return (
    <Panel title="小说档案" subtitle="Novel Archive" className="lg:min-h-0" bodyClassName="p-0">
      <div ref={scrollRef} className="h-full overflow-y-auto px-5 pb-6 pt-1 sm:px-6">
        <NovelReader />
        <section className="mt-6" aria-label="盗作与互文证物">
          <h3 className="mb-3 flex items-baseline gap-2 font-serif text-[15px] text-foam/90">
            盗作与互文证物
            <span className="text-xs text-mist">Evidence · {list.length} 件</span>
          </h3>
          <EvidenceList />
        </section>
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
        <PlagMotifGraph />
      </div>
      <PlagMotifInfo />
    </Panel>
  )
}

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
