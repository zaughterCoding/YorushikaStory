// Part 5 默认主视图「书简与原稿」。
//   桌面：左栏书简队列 / 中栏原稿纸 + 关联考据 / 右栏可折叠意象星图（lg 以下以意象胶囊条代替）。
//   手机（< md）：顶部「原稿阅读 / 书简目录」单屏切换 + 横向意象胶囊条，原稿纸底部附上一封 / 下一封翻页条。
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronLeft, ChevronRight, Mail, Network, PanelRightClose } from 'lucide-react'
import { ActFilterBar, EnvelopeList } from '../../components/nininshou/EnvelopeList'
import { IntertextCard } from '../../components/nininshou/IntertextCard'
import { ManuscriptPaper } from '../../components/nininshou/ManuscriptPaper'
import { NininMotifChips, NininMotifGraph, NininMotifInfo } from '../../components/nininshou/NininMotifPanel'
import { nininIntertextsByLetter, nininLetterById, nininLetters } from '../../data'
import { useIsMobile } from '../../hooks/useMediaQuery'
import { useNininStore } from '../../store/useNininStore'

export function LettersView() {
  return useIsMobile() ? <MobileLetters /> : <DesktopLetters />
}

// ———————— 桌面 ————————

function DesktopLetters() {
  const motifOpen = useNininStore((s) => s.motifPanelOpen)
  return (
    <div
      className={`grid items-start gap-5 md:grid-cols-[240px_minmax(0,1fr)] ${
        motifOpen
          ? 'lg:grid-cols-[240px_minmax(0,1fr)_360px] xl:grid-cols-[280px_minmax(0,1fr)_420px]'
          : 'lg:grid-cols-[260px_minmax(0,1fr)_44px] xl:grid-cols-[280px_minmax(0,1fr)_44px]'
      }`}
    >
      <aside data-envelope-scroller className="glass-panel md:sticky md:top-4 md:max-h-[calc(100dvh-140px)] md:overflow-y-auto">
        <div className="sticky top-0 z-10 border-b border-veil/10 bg-deep/80 px-4 pb-2.5 pt-4 backdrop-blur-md">
          <p className="flex items-center gap-1.5 font-serif text-[15px] text-foam">
            <Mail className="size-4 text-[var(--redpen)]" /> 书简队列
            <span className="ml-auto text-[11px] text-mist">{nininLetters.length} 封往来</span>
          </p>
          <div className="mt-2">
            <ActFilterBar />
          </div>
        </div>
        <div className="p-3">
          <EnvelopeList />
        </div>
      </aside>

      <ReadingColumn />

      <MotifColumn />
    </div>
  )
}

function ReadingColumn({ footer }: { footer?: React.ReactNode }) {
  const activeId = useNininStore((s) => s.activeLetterId)
  const letter = nininLetterById.get(activeId) ?? nininLetters[0]
  const inters = nininIntertextsByLetter(letter.id)
  return (
    <div className="min-w-0 space-y-5">
      <div className="lg:hidden max-md:hidden">
        <NininMotifChips />
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={letter.id}
          initial={{ opacity: 0, y: 10, rotate: -0.4 }}
          animate={{ opacity: 1, y: 0, rotate: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <ManuscriptPaper letter={letter} footer={footer} />
        </motion.div>
      </AnimatePresence>

      {inters.length > 0 && (
        <section aria-label="关联考据">
          <h3 className="mb-2.5 flex items-baseline gap-2 font-serif text-[15px] text-foam">
            关联考据
            <span className="text-xs text-mist">本封书简曲目涉及的文学引用与互文 · {inters.length} 条</span>
          </h3>
          <div className="grid gap-3 2xl:grid-cols-2">
            {inters.map((i) => (
              <IntertextCard key={i.id} inter={i} dense />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

/** 右栏：可折叠意象星图（lg 以上）；收起时为一道竖排书签 */
function MotifColumn() {
  const open = useNininStore((s) => s.motifPanelOpen)
  const setOpen = useNininStore((s) => s.setMotifPanelOpen)
  return (
    <aside className="max-lg:hidden lg:sticky lg:top-4">
      {open ? (
        <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className="glass-panel overflow-hidden">
          <div className="flex items-center gap-2 px-4 pb-1 pt-3.5">
            <Network className="size-4 text-accent" />
            <span className="font-serif text-[15px] text-foam">意象星图</span>
            <span className="text-[11px] text-mist">Motifs</span>
            <button onClick={() => setOpen(false)} className="ml-auto rounded p-1 text-mist hover:bg-veil/5 hover:text-foam" aria-label="收起意象星图">
              <PanelRightClose className="size-4" />
            </button>
          </div>
          <div className="relative h-[min(480px,54dvh)] overflow-hidden">
            <NininMotifGraph />
          </div>
          <NininMotifInfo />
        </motion.div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          aria-label="展开意象星图"
          className="glass-panel flex w-11 flex-col items-center gap-2 py-4 text-mist transition hover:text-foam"
        >
          <Network className="size-4 text-accent" />
          <span className="font-serif text-[13px] tracking-[0.3em] [writing-mode:vertical-rl]">意象星图</span>
        </button>
      )}
    </aside>
  )
}

// ———————— 手机 ————————

function MobileLetters() {
  const pane = useNininStore((s) => s.mobilePane)
  const setPane = useNininStore((s) => s.setMobilePane)
  return (
    <div className="space-y-3">
      <div role="tablist" aria-label="书简与原稿" className="grid grid-cols-2 rounded-full border border-veil/12 p-0.5">
        {(
          [
            ['read', '✉️ 原稿阅读'],
            ['list', '📮 书简目录'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={pane === id}
            onClick={() => setPane(id)}
            className={`rounded-full py-1.5 text-sm transition ${pane === id ? 'bg-foam text-abyss' : 'text-foam/75'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <NininMotifChips />
      {pane === 'read' ? (
        <ReadingColumn footer={<PageTurner />} />
      ) : (
        <div className="glass-panel p-3">
          <div className="mb-3">
            <ActFilterBar />
          </div>
          <EnvelopeList
            onOpen={() => {
              setPane('read')
              window.scrollTo({ top: 0 })
            }}
          />
        </div>
      )}
    </div>
  )
}

/** 原稿纸地脚的单手翻页条 */
function PageTurner() {
  const activeId = useNininStore((s) => s.activeLetterId)
  const step = useNininStore((s) => s.stepLetter)
  const i = nininLetters.findIndex((l) => l.id === activeId)
  const go = (d: number) => {
    step(d)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  return (
    <div className="flex items-center gap-2 pt-1">
      <button
        onClick={() => go(-1)}
        disabled={i <= 0}
        className="flex flex-1 items-center justify-center gap-1 rounded-full border border-veil/15 py-2 text-sm text-foam/85 disabled:opacity-35"
      >
        <ChevronLeft className="size-4" /> 上一封
      </button>
      <span className="shrink-0 font-serif text-xs tabular-nums text-mist">
        {i + 1} / {nininLetters.length}
      </span>
      <button
        onClick={() => go(1)}
        disabled={i >= nininLetters.length - 1}
        className="flex flex-1 items-center justify-center gap-1 rounded-full border border-veil/15 py-2 text-sm text-foam/85 disabled:opacity-35"
      >
        下一封 <ChevronRight className="size-4" />
      </button>
    </div>
  )
}
