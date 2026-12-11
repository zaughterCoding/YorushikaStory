// Part 1 · 胶片放映（默认主视图）
//   顶部：胶卷筛选 + 意象星图抽屉开关（手机端为横向意象胶囊条）
//   上半：<SummerFilmstrip /> 35mm 胶片轨
//   下半：左「透光放映窗」/ 右「夏日切片档案 + 关联考据 + 伏笔传送门」（手机单栏）
import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { NATSU_ROLL_LABEL, NATSU_ROLLS, natsuIntertextsBySong, natsuMotifGraph, natsuSceneBySong, natsuSongs, natsuSongsByRoll } from '../../data'
import { NatsuMotifChips, NatsuMotifGraph, NatsuMotifInfo } from '../../components/natsukusa/NatsuMotifPanel'
import { OriginCard } from '../../components/natsukusa/OriginCard'
import { ProjectionWindow } from '../../components/natsukusa/ProjectionWindow'
import { SceneCard } from '../../components/natsukusa/SceneCard'
import { SummerFilmstrip } from '../../components/natsukusa/SummerFilmstrip'
import { ROLL_COLOR } from '../../components/natsukusa/meta'
import { useFooterClearance } from '../../hooks/useFooterClearance'
import { useNatsuActiveSongId, useNatsuStore, type NatsuRollFilter } from '../../store/useNatsuStore'

export function ProjectorView() {
  const drawerOpen = useNatsuStore((s) => s.motifDrawerOpen)
  return (
    <div className={`space-y-4 transition-[padding] duration-300 lg:space-y-5 ${drawerOpen ? 'md:pr-[400px] xl:pr-[440px]' : ''}`}>
      <FilterBar />
      <div className="md:hidden">
        <NatsuMotifChips />
      </div>
      <SummerFilmstrip />
      {/* 双栏由可用宽度（容器查询）决定：意象星图抽屉展开挤窄内容区时自动改为单栏 */}
      <div className="@container">
        <div className="grid gap-4 @3xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] @3xl:gap-5">
          <div className="min-w-0 @3xl:sticky @3xl:top-0 @3xl:self-start">
            <ProjectionWindow />
          </div>
          <ArchiveColumn />
        </div>
      </div>
      <MotifDrawer />
    </div>
  )
}

const FILTERS: { id: NatsuRollFilter; label: string; count: number; color?: string }[] = [
  { id: 'all', label: '全部', count: natsuSongs.length },
  ...NATSU_ROLLS.map((r) => ({
    id: r,
    label: `Roll 0${NATSU_ROLL_LABEL[r].no} · ${r === 'roll-01' ? '夏草' : '負け犬'}`,
    count: natsuSongsByRoll(r).length,
    color: ROLL_COLOR[r],
  })),
]

function FilterBar() {
  const rollFilter = useNatsuStore((s) => s.rollFilter)
  const setRollFilter = useNatsuStore((s) => s.setRollFilter)
  const drawerOpen = useNatsuStore((s) => s.motifDrawerOpen)
  const setDrawerOpen = useNatsuStore((s) => s.setMotifDrawerOpen)
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="radiogroup" aria-label="胶卷筛选" className="flex flex-wrap gap-1.5">
        {FILTERS.map((f) => {
          const on = f.id === rollFilter
          const c = f.color ?? 'var(--color-foam)'
          return (
            <button
              key={f.id}
              role="radio"
              aria-checked={on}
              onClick={() => setRollFilter(f.id)}
              className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12.5px] transition ${on ? '' : 'border-veil/10 text-foam/75 hover:bg-veil/5'}`}
              style={on ? { borderColor: `color-mix(in oklab, ${c} 60%, transparent)`, background: `color-mix(in oklab, ${c} 12%, transparent)`, color: f.color } : undefined}
            >
              {f.color && <span className="size-1.5 rounded-full" style={{ background: f.color }} />}
              {f.label}
              <span className="font-mono text-[10.5px] opacity-70">{f.id === 'all' ? `${f.count} 帧` : f.count}</span>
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

function ArchiveColumn() {
  const id = useNatsuActiveSongId()
  const scene = natsuSceneBySong(id)
  const inters = natsuIntertextsBySong(id)
  return (
    <div className="min-w-0 space-y-4">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={scene?.id ?? 'none'} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          {scene && <SceneCard scene={scene} activeSongId={id} />}
        </motion.div>
      </AnimatePresence>
      <section aria-label="关联考据" className="glass-panel p-4 lg:p-5">
        <h3 className="flex items-baseline gap-2 font-serif text-[15px] font-semibold text-foam">
          关联考据
          <span className="text-[11px] font-normal text-mist">
            <span lang="ja">意象の萌芽</span> · {inters.length} 组
          </span>
        </h3>
        {inters.length ? (
          <div className="mt-3 space-y-3">
            {inters.map((i) => (
              <OriginCard key={i.id} inter={i} activeSongId={id} compact />
            ))}
          </div>
        ) : (
          <p className="mt-2 text-xs text-mist">这一帧暂无收录的互文考据。</p>
        )}
      </section>
    </div>
  )
}

// ———————— 意象星图抽屉（md 及以上） ————————

function MotifDrawer() {
  const open = useNatsuStore((s) => s.motifDrawerOpen)
  const setOpen = useNatsuStore((s) => s.setMotifDrawerOpen)
  const top = useHeaderBottom(open)
  const bottom = useFooterClearance(open)
  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          aria-label="意象星图"
          style={{ top, bottom }}
          className="fixed right-0 z-20 flex w-[400px] flex-col border-l border-veil/10 bg-deep/90 backdrop-blur-xl max-md:hidden xl:w-[440px]"
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', stiffness: 260, damping: 32 }}
        >
          <div className="flex items-center justify-between border-b border-veil/10 px-4 py-3">
            <p className="font-serif text-sm text-foam">
              意象星图{' '}
              <span className="ml-1 text-[11px] text-mist">
                {natsuMotifGraph.nodes.length} 个意象 · {natsuSongs.length} 帧
              </span>
            </p>
            <button onClick={() => setOpen(false)} aria-label="收起意象星图" className="text-mist hover:text-foam">
              <X className="size-4" />
            </button>
          </div>
          <div className="relative min-h-0 flex-1">
            <NatsuMotifGraph />
          </div>
          <NatsuMotifInfo />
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
