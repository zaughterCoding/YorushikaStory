// 意象星图：d3-force 计算布局，React 渲染 SVG。
// 异构图：意象节点（标签胶囊，按 weight 缩放）+ 曲目节点（篇章色光点，高亮时显示曲名）。
// MotifGraphCanvas 与篇章无关（数据与交互全部经 props 传入）；MotifGraph 是 Part 2 的外壳。
import {
  forceCollide,
  forceLink,
  forceManyBody,
  forceSimulation,
  forceX,
  forceY,
  type Simulation,
  type SimulationLinkDatum,
  type SimulationNodeDatum,
} from 'd3-force'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useShallow } from 'zustand/react/shallow'
import { motifGraph, songById } from '../../data'
import { selectActiveMotifIds, selectFocusedMotifId, useArchiveStore } from '../../store/useArchiveStore'
import type { MotifGraph as MotifGraphData } from '../../types'
import { PERSPECTIVE_COLOR } from '../map/geo'
import { alpha } from '../../theme'

interface GNode extends SimulationNodeDatum {
  id: string
  kind: 'motif' | 'song'
  label: string
  weight: number
  color?: string
  w: number // 渲染宽度（意象胶囊）
}
interface GLink extends SimulationLinkDatum<GNode> {
  source: GNode
  target: GNode
  relationZh: string
}

const PAD = 18
const motifFont = (weight: number) => 11.5 + (weight - 6) * 0.45

type SongOf = (id: string) => { titleJa: string; color: string } | undefined

function buildGraph(data: MotifGraphData, songOf: SongOf) {
  const nodes: GNode[] = data.nodes.map((m) => ({
    id: m.id,
    kind: 'motif',
    label: m.labelJa,
    weight: m.weight,
    w: m.labelJa.length * motifFont(m.weight) + 18,
  }))
  const ids = new Set(nodes.map((n) => n.id))
  for (const l of data.links) {
    for (const end of [l.source, l.target]) {
      const s = songOf(end)
      if (s && !ids.has(end)) {
        ids.add(end)
        nodes.push({ id: end, kind: 'song', label: s.titleJa, weight: 1, color: s.color, w: 0 })
      }
    }
  }
  const byId = new Map(nodes.map((n) => [n.id, n]))
  const links: GLink[] = data.links.map((l) => ({ source: byId.get(l.source)!, target: byId.get(l.target)!, relationZh: l.relationZh }))
  return { nodes, links, byId }
}

/** 节点 → 邻居 id 集合 */
function neighborMap(links: GLink[]) {
  const m = new Map<string, Set<string>>()
  for (const l of links) {
    for (const [a, b] of [
      [l.source.id, l.target.id],
      [l.target.id, l.source.id],
    ]) {
      if (!m.has(a)) m.set(a, new Set())
      m.get(a)!.add(b)
    }
  }
  return m
}

const p2SongOf: SongOf = (id) => {
  const s = songById.get(id)
  return s && { titleJa: s.titleJa, color: PERSPECTIVE_COLOR[s.perspective] }
}

/** Part 2 · 时空书信的意象星图 */
export function MotifGraph() {
  const focused = useArchiveStore(selectFocusedMotifId)
  const selectedMotifId = useArchiveStore((s) => s.selectedMotifId)
  const activeMotifIds = useArchiveStore(useShallow(selectActiveMotifIds))
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const selectMotif = useArchiveStore((s) => s.selectMotif)
  const hoverMotif = useArchiveStore((s) => s.hoverMotif)
  const focusSong = useArchiveStore((s) => s.focusSong)
  return (
    <MotifGraphCanvas
      data={motifGraph}
      songOf={p2SongOf}
      focused={focused}
      selectedMotifId={selectedMotifId}
      activeMotifIds={activeMotifIds}
      activeSongId={activeSongId}
      onSelectMotif={selectMotif}
      onHoverMotif={hoverMotif}
      onSongClick={focusSong}
    />
  )
}

export interface MotifGraphCanvasProps {
  data: MotifGraphData
  songOf: SongOf
  /** 悬停或选中的意象（优先于 activeMotifIds） */
  focused: string | null
  selectedMotifId: string | null
  activeMotifIds: string[]
  activeSongId: string | null
  onSelectMotif: (id: string) => void
  onHoverMotif: (id: string | null) => void
  onSongClick: (id: string) => void
  /** 在意象胶囊右上角加一个小圆点（如「跨篇章共通意象」） */
  markedMotifIds?: ReadonlySet<string>
  markTitle?: string
}

export function MotifGraphCanvas({
  data,
  songOf,
  focused,
  selectedMotifId,
  activeMotifIds,
  activeSongId,
  onSelectMotif: selectMotif,
  onHoverMotif: hoverMotif,
  onSongClick: focusSong,
  markedMotifIds,
  markTitle,
}: MotifGraphCanvasProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const simRef = useRef<Simulation<GNode, GLink> | null>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const sizeRef = useRef(size)
  sizeRef.current = size
  const [, setFrame] = useState(0)
  const [hoverSong, setHoverSong] = useState<string | null>(null)
  // 数据与曲目解析在外壳中是模块级常量，只在挂载时建图
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const graph = useMemo(() => buildGraph(data, songOf), [data])
  const neighbors = useMemo(() => neighborMap(graph.links), [graph])

  // —— 尺寸跟随容器 ——
  useEffect(() => {
    const el = wrapRef.current!
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect
      setSize((s) => (Math.abs(s.w - width) < 2 && Math.abs(s.h - height) < 2 ? s : { w: width, h: height }))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // —— 力导模拟：首次按尺寸播种，之后尺寸变化仅更新向心力 ——
  useEffect(() => {
    const { w, h } = size
    if (!w || !h) return
    let sim = simRef.current
    if (!sim) {
      graph.nodes.forEach((n, i) => {
        const a = (i / graph.nodes.length) * Math.PI * 2
        n.x = w / 2 + Math.cos(a) * w * 0.3
        n.y = h / 2 + Math.sin(a) * h * 0.35
      })
      sim = forceSimulation<GNode>(graph.nodes)
        .force(
          'link',
          forceLink<GNode, GLink>(graph.links)
            .id((d) => d.id)
            .distance((l) => (l.source.kind === 'motif' && l.target.kind === 'motif' ? 78 : 40))
            .strength(0.55),
        )
        .force('charge', forceManyBody<GNode>().strength((d) => (d.kind === 'motif' ? -230 : -55)))
        .force('collide', forceCollide<GNode>().radius((d) => (d.kind === 'motif' ? d.w / 2 + 4 : 9)))
        .alphaDecay(0.03)
      sim.on('tick', () => {
        for (const n of graph.nodes) {
          const rx = n.kind === 'motif' ? n.w / 2 + 2 : 6
          const { w: W, h: H } = sizeRef.current
          n.x = Math.max(PAD + rx, Math.min(W - PAD - rx, n.x!))
          n.y = Math.max(PAD + 12, Math.min(H - PAD - 12, n.y!))
        }
        setFrame((f) => (f + 1) % 1e6)
      })
      simRef.current = sim
    }
    // 高窄面板：横向约束强一些
    sim.force('x', forceX<GNode>(w / 2).strength(h > w ? 0.09 : 0.04))
    sim.force('y', forceY<GNode>(h / 2).strength(h > w ? 0.025 : 0.06))
    sim.alpha(0.6).restart()
  }, [size, graph])

  useEffect(() => {
    return () => {
      simRef.current?.stop()
    }
  }, [])

  // —— 高亮集合 ——
  const { litNodes, litLinks } = useMemo(() => {
    const nodes = new Set<string>()
    if (focused) {
      nodes.add(focused)
      neighbors.get(focused)?.forEach((id) => nodes.add(id))
    } else {
      activeMotifIds.forEach((id) => nodes.add(id))
      if (activeSongId) nodes.add(activeSongId)
    }
    const links = new Set(
      graph.links
        .filter((l) =>
          focused
            ? l.source.id === focused || l.target.id === focused
            : nodes.has(l.source.id) && nodes.has(l.target.id),
        )
        .map((l) => `${l.source.id}|${l.target.id}`),
    )
    return { litNodes: nodes, litLinks: links }
  }, [focused, activeMotifIds, activeSongId, neighbors, graph])

  // —— 拖拽（位移小于 4px 视为点击） ——
  const drag = useRef<{ node: GNode; x0: number; y0: number; moved: boolean } | null>(null)
  const toLocal = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const onDown = (node: GNode) => (e: React.PointerEvent) => {
    ;(e.currentTarget as Element).setPointerCapture(e.pointerId)
    const p = toLocal(e)
    drag.current = { node, x0: p.x, y0: p.y, moved: false }
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const p = toLocal(e)
    if (!d.moved && Math.hypot(p.x - d.x0, p.y - d.y0) < 4) return
    if (!d.moved) simRef.current?.alphaTarget(0.25).restart()
    d.moved = true
    d.node.fx = p.x
    d.node.fy = p.y
  }
  const onUp = () => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (d.moved) {
      d.node.fx = d.node.fy = null
      simRef.current?.alphaTarget(0)
      return
    }
    if (d.node.kind === 'motif') selectMotif(d.node.id)
    else focusSong(d.node.id)
  }

  const dimOthers = !!focused

  return (
    <div ref={wrapRef} className="absolute inset-0">
      {/* 坐标在 effect 中播种，播种前不渲染，避免 translate(undefined) */}
      {size.w > 0 && graph.nodes[0].x != null && (
        <svg ref={svgRef} width={size.w} height={size.h} className="select-none" onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <defs>
            <filter id="motif-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3.5" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* 连线：先画暗线，再画高亮线 */}
          {[false, true].map((litPass) =>
            graph.links.map((l) => {
              const key = `${l.source.id}|${l.target.id}`
              const lit = litLinks.has(key)
              if (lit !== litPass) return null
              return (
                <path
                  key={`${key}-${litPass}`}
                  d={curve(l.source, l.target)}
                  fill="none"
                  strokeOpacity={lit ? 0.85 : dimOthers ? 0.08 : 0.3}
                  strokeWidth={lit ? 1.6 : 1}
                  style={{ stroke: lit ? 'var(--color-accent)' : 'var(--graph-link)', transition: 'stroke-opacity .3s' }}
                >
                  <title>{l.relationZh}</title>
                </path>
              )
            }),
          )}

          {/* 曲目节点 */}
          {graph.nodes
            .filter((n) => n.kind === 'song')
            .map((n) => {
              const lit = litNodes.has(n.id)
              const active = n.id === activeSongId
              const c = n.color ?? 'var(--color-both)'
              const showLabel = lit || hoverSong === n.id
              return (
                <g
                  key={n.id}
                  transform={`translate(${n.x},${n.y})`}
                  className="cursor-pointer"
                  opacity={dimOthers && !lit ? 0.25 : 1}
                  onPointerDown={onDown(n)}
                  onPointerEnter={() => setHoverSong(n.id)}
                  onPointerLeave={() => setHoverSong(null)}
                  style={{ transition: 'opacity .3s' }}
                >
                  <circle r={12} fill="transparent" />
                  {active && <circle r={10} style={{ fill: c }} opacity={0.25} filter="url(#motif-glow)" />}
                  <circle r={active ? 5.5 : lit ? 4.5 : 3.2} style={{ fill: c }} stroke={active ? '#fff' : 'none'} strokeWidth={1.5} />
                  {showLabel && (
                    <text
                      x={0}
                      y={-10}
                      textAnchor="middle"
                      fontSize={11}
                      style={{ fill: c, stroke: 'var(--color-deep)' }}
                      strokeWidth={3}
                      paintOrder="stroke"
                      className="pointer-events-none font-serif"
                      lang="ja"
                    >
                      {n.label}
                    </text>
                  )}
                </g>
              )
            })}

          {/* 意象节点 */}
          {graph.nodes
            .filter((n) => n.kind === 'motif')
            .map((n) => {
              const lit = litNodes.has(n.id)
              const selected = n.id === selectedMotifId
              const fs = motifFont(n.weight)
              return (
                <g
                  key={n.id}
                  transform={`translate(${n.x},${n.y})`}
                  className="cursor-pointer"
                  opacity={dimOthers && !lit ? 0.35 : 1}
                  onPointerDown={onDown(n)}
                  onPointerEnter={() => hoverMotif(n.id)}
                  onPointerLeave={() => hoverMotif(null)}
                  style={{ transition: 'opacity .3s' }}
                  role="button"
                  aria-pressed={selected}
                  aria-label={`意象：${n.label}`}
                >
                  <rect
                    x={-n.w / 2}
                    y={-13}
                    width={n.w}
                    height={26}
                    rx={6}
                    style={{
                      fill: lit ? alpha('var(--color-accent)', 0.14) : 'var(--graph-pill)',
                      stroke: lit ? 'var(--color-accent)' : 'var(--graph-pill-stroke)',
                    }}
                    strokeWidth={selected ? 2 : 1.2}
                    filter={selected ? 'url(#motif-glow)' : undefined}
                  />
                  <text lang="ja" textAnchor="middle" dy="0.36em" fontSize={fs} style={{ fill: lit ? 'var(--color-accent)' : 'var(--color-foam)' }} className="pointer-events-none font-serif">
                    {n.label}
                  </text>
                  {markedMotifIds?.has(n.id) && (
                    <circle cx={n.w / 2 - 3} cy={-11} r={3.2} style={{ fill: 'var(--color-accent)', stroke: 'var(--color-deep)' }} strokeWidth={1.2}>
                      {markTitle && <title>{markTitle}</title>}
                    </circle>
                  )}
                </g>
              )
            })}
        </svg>
      )}
    </div>
  )
}

/** 带轻微弧度的连线，让星图更有机 */
function curve(a: GNode, b: GNode) {
  const mx = (a.x! + b.x!) / 2
  const my = (a.y! + b.y!) / 2
  const dx = b.x! - a.x!
  const dy = b.y! - a.y!
  const cx = mx - dy * 0.15
  const cy = my + dx * 0.15
  return `M${a.x},${a.y} Q${cx},${cy} ${b.x},${b.y}`
}
