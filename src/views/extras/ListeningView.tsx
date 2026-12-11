// Part 6 · 黑胶试听（默认主视图）
//   顶部：单曲分类筛选胶囊 + 意象星图抽屉开关（手机端为横向意象胶囊条）
//   主舞台：左 <VinylCrate /> 7 寸单曲架 / 右 <VinylTurntable /> 唱机 + 唱片内页 + 联动签 + 关联考据
//   （双栏由可用宽度决定：抽屉展开挤窄内容区时自动改为单栏；手机端上下紧凑排布，单曲架横滑挑片）
import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { extraIntertextsBySong, extraMotifGraph, extraSongById, extraSongs } from '../../data'
import { ExtraOriginCard } from '../../components/extras/ExtraOriginCard'
import { ExtrasMotifChips, ExtrasMotifGraph, ExtrasMotifInfo } from '../../components/extras/ExtrasMotifPanel'
import { LinerNotes, TieInCard } from '../../components/extras/LinerNotes'
import { CRATE_FILTERS } from '../../components/extras/meta'
import { VinylCrate } from '../../components/extras/VinylCrate'
import { VinylTurntable } from '../../components/extras/VinylTurntable'
import { useExtrasActiveSongId, useExtrasStore } from '../../store/useExtrasStore'

/** 独立滚动区：滚到头不把滚动链传给外层，细滚动条 */
const SCROLL_PANE = 'overscroll-contain [scrollbar-width:thin]'
/** 桌面双栏下的单栏滚动区：撑满行高、自己滚；-m-2 p-2 给面板阴影留出不被裁切的余量 */
const COLUMN_PANE = `lg:@4xl:static lg:@4xl:-m-2 lg:@4xl:min-h-0 lg:@4xl:self-stretch lg:@4xl:overflow-y-auto lg:@4xl:p-2 ${SCROLL_PANE}`

export function ListeningView() {
  const drawerOpen = useExtrasStore((s) => s.motifDrawerOpen)
  return (
    <div className={`space-y-4 transition-[padding] duration-300 lg:flex lg:h-full lg:min-h-0 lg:flex-col lg:space-y-5 ${drawerOpen ? 'md:pr-[400px] xl:pr-[440px]' : ''}`}>
      <FilterBar />
      <div className="md:hidden">
        <ExtrasMotifChips />
      </div>
      {/* 桌面端：单栏时整块内容区滚动；双栏时左右两栏各自独立滚动，滚轮只作用于指针所在的一侧 */}
      <div className={`@container lg:-m-2 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:p-2 ${SCROLL_PANE}`}>
        <div className="grid gap-4 @4xl:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] @4xl:gap-5 lg:@4xl:h-full lg:@4xl:grid-rows-[minmax(0,1fr)]">
          <div className={`min-w-0 @4xl:sticky @4xl:top-0 @4xl:self-start ${COLUMN_PANE}`}>
            <VinylCrate />
          </div>
          <div className={`min-w-0 ${COLUMN_PANE}`}>
            <ListeningColumn />
          </div>
        </div>
      </div>
      <MotifDrawer />
    </div>
  )
}

function FilterBar() {
  const filter = useExtrasStore((s) => s.crateFilter)
  const setFilter = useExtrasStore((s) => s.setCrateFilter)
  const drawerOpen = useExtrasStore((s) => s.motifDrawerOpen)
  const setDrawerOpen = useExtrasStore((s) => s.setMotifDrawerOpen)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="radiogroup" aria-label="单曲分类筛选" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
        {CRATE_FILTERS.map((f) => {
          const on = f.id === filter
          const empty = f.count === 0
          return (
            <button
              key={f.id}
              role="radio"
              aria-checked={on}
              disabled={empty}
              title={empty ? '暂无这一类单曲，新单发行后会出现在这里' : undefined}
              aria-label={empty ? `${f.label}（暂无单曲）` : undefined}
              onClick={() => setFilter(f.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] transition disabled:cursor-not-allowed disabled:opacity-40 ${
                on ? 'border-accent/60 bg-accent/10 text-accent' : 'border-veil/10 text-foam/75 enabled:hover:bg-veil/5'
              }`}
            >
              {f.label}
              <span className="font-mono text-[10.5px] opacity-70">{f.id === 'all' ? `${f.count} 张` : f.count}</span>
            </button>
          )
        })}
      </div>
      <button
        onClick={() => setDrawerOpen(!drawerOpen)}
        aria-pressed={drawerOpen}
        className={`ml-auto flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] transition max-md:hidden ${drawerOpen ? 'border-accent/60 bg-accent/10 text-accent' : 'border-veil/10 text-foam/75 hover:bg-veil/5'}`}
      >
        <Sparkles className="size-3.5" />
        意象星图
      </button>
    </div>
  )
}

function ListeningColumn() {
  const id = useExtrasActiveSongId()
  const song = extraSongById.get(id)!
  const inters = extraIntertextsBySong(id)
  return (
    <div className="min-w-0 space-y-4">
      <VinylTurntable />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={id} className="space-y-4" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <LinerNotes song={song} />
          <TieInCard song={song} />
          <section aria-label="关联考据" className="glass-panel p-4 lg:p-5">
            <h3 className="flex items-baseline gap-2 font-serif text-[15px] font-semibold text-foam">
              关联考据
              <span className="text-[11px] font-normal text-mist">
                <span lang="ja">出典と縁</span> · {inters.length} 组
              </span>
            </h3>
            {inters.length ? (
              <div className="mt-3 space-y-3">
                {inters.map((i) => (
                  <ExtraOriginCard key={i.id} inter={i} activeSongId={id} compact />
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-mist">这张单曲暂无收录的互文考据。</p>
            )}
          </section>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

// ———————— 意象星图抽屉（md 及以上） ————————

function MotifDrawer() {
  const open = useExtrasStore((s) => s.motifDrawerOpen)
  const setOpen = useExtrasStore((s) => s.setMotifDrawerOpen)
  const top = useHeaderBottom(open)
  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          aria-label="意象星图"
          style={{ top }}
          className="fixed bottom-0 right-0 z-20 flex w-[400px] flex-col border-l border-veil/10 bg-deep/90 backdrop-blur-xl max-md:hidden xl:w-[440px]"
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', stiffness: 260, damping: 32 }}
        >
          <div className="flex items-center justify-between border-b border-veil/10 px-4 py-3">
            <p className="font-serif text-sm text-foam">
              意象星图{' '}
              <span className="ml-1 text-[11px] text-mist">
                {extraMotifGraph.nodes.length} 个意象 · {extraSongs.length} 张单曲
              </span>
            </p>
            <button onClick={() => setOpen(false)} aria-label="收起意象星图" className="text-mist hover:text-foam">
              <X className="size-4" />
            </button>
          </div>
          <div className="relative min-h-0 flex-1">
            <ExtrasMotifGraph />
          </div>
          <ExtrasMotifInfo />
        </motion.aside>
      )}
    </AnimatePresence>
  )
}

/** 顶栏底边位置：抽屉紧贴顶栏下方（顶栏高度随断点变化） */
function useHeaderBottom(active: boolean) {
  const [bottom, setBottom] = useState(64)
  useEffect(() => {
    if (!active) return
    const header = document.querySelector('header')
    if (!header) return
    const update = () => setBottom(Math.max(0, header.getBoundingClientRect().bottom))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(header)
    window.addEventListener('scroll', update, { passive: true })
    return () => {
      ro.disconnect()
      window.removeEventListener('scroll', update)
    }
  }, [active])
  return bottom
}
