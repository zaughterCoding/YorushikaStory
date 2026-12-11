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
const SONG_FONT = 11
/** 胶囊半高（矩形 26px）与曲目光点的碰撞半径 */
const PILL_HH = 13
const DOT_R = 7
/** 节点之间至少保留的空隙 */
const GAP = 6

/** 估算文字宽度：CJK / 全角按 1em，拉丁字母按 0.56em */
const textWidth = (s: string, fs: number) => {
  let w = 0
  for (const ch of s) w += ch.codePointAt(0)! > 0x2e80 ? fs : fs * 0.56
  return w
}

/** 节点的碰撞半宽 / 半高：意象是整块胶囊；当前曲目连同上方曲名一起预留空间 */
function halfExtents(n: GNode, labeledId: string | null) {
  if (n.kind === 'motif') return { hw: n.w / 2 + 2, hh: PILL_HH + 1 }
  if (n.id === labeledId) return { hw: Math.max(DOT_R, textWidth(n.label, SONG_FONT) / 2 + 3), hh: 19 }
  return { hw: DOT_R, hh: DOT_R }
}

/**
 * 轴对齐矩形碰撞（替代圆形 forceCollide）：宽胶囊不再与左右邻居重叠，
 * 沿重叠较小的轴推开；意象胶囊更「重」，曲目光点让位更多。
 */
function forceBoxCollide(labeledRef: { current: string | null }, strength = 0.85) {
  let nodes: GNode[] = []
  const force = () => {
    const labeled = labeledRef.current
    const ext = nodes.map((n) => halfExtents(n, labeled))
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i]
      for (let j = i + 1; j < nodes.length; j++) {
        const b = nodes[j]
        const ea = ext[i]
        const eb = ext[j]
        const ax = a.x! + a.vx!
        const ay = a.y! + a.vy!
        const bx = b.x! + b.vx!
        const by = b.y! + b.vy!
        let dx = bx - ax
        let dy = by - ay
        const ox = ea.hw + eb.hw + GAP - Math.abs(dx)
        const oy = ea.hh + eb.hh + GAP - Math.abs(dy)
        if (ox <= 0 || oy <= 0) continue
        // 完全重合时给一个确定性的微小方向，避免除零与抖动
        if (dx === 0 && dy === 0) dx = i < j ? -0.5 : 0.5
        const ma = a.kind === 'motif' ? 3 : 1
        const mb = b.kind === 'motif' ? 3 : 1
        const ka = mb / (ma + mb)
        const kb = ma / (ma + mb)
        if (ox < oy) {
          const s = Math.sign(dx) * ox * strength
          a.vx! -= s * ka
          b.vx! += s * kb
        } else {
          if (dy === 0) dy = 0.5
          const s = Math.sign(dy) * oy * strength
          a.vy! -= s * ka
          b.vy! += s * kb
        }
      }
    }
  }
  force.initialize = (ns: GNode[]) => {
    nodes = ns
  }
  return force
}

type Box = { x0: number; y0: number; x1: number; y1: number }
const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0))

interface LabelPlacement {
  x: number
  y: number
  anchor: 'start' | 'middle' | 'end'
}

/**
 * 曲名标签避让：依次尝试「上 / 下 / 右 / 左」四个位置，选与意象胶囊、其他光点、已摆放标签重叠最少
 * 且不出画布的那个；最后把标签水平夹回画布内（不再被 SVG 边缘裁切）。
 */
function placeLabels(nodes: GNode[], shown: GNode[], W: number, H: number, priority: string | null) {
  const obstacles: Box[] = nodes.map((n) => {
    const hw = n.kind === 'motif' ? n.w / 2 + 2 : 5
    const hh = n.kind === 'motif' ? PILL_HH + 1 : 5
    return { x0: n.x! - hw, y0: n.y! - hh, x1: n.x! + hw, y1: n.y! + hh }
  })
  const placed: Box[] = []
  const result = new Map<string, LabelPlacement>()
  // 当前曲目优先挑位置
  const order = [...shown].sort((a, b) => (a.id === priority ? -1 : b.id === priority ? 1 : 0))
  for (const n of order) {
    const tw = textWidth(n.label, SONG_FONT)
    const th = SONG_FONT + 2
    const off = n.id === priority ? 12 : 10
    const cands = [
      { dx: 0, dy: -off, anchor: 'middle' as const }, // 上
      { dx: 0, dy: off + th - 2, anchor: 'middle' as const }, // 下
      { dx: off, dy: 4, anchor: 'start' as const }, // 右
      { dx: -off, dy: 4, anchor: 'end' as const }, // 左
    ]
    let best: { p: LabelPlacement; box: Box; score: number } | null = null
    cands.forEach((c, ci) => {
      let lx = n.x! + c.dx
      // 夹回画布：先按锚点算出左右边界，再整体平移
      const left = c.anchor === 'middle' ? lx - tw / 2 : c.anchor === 'start' ? lx : lx - tw
      const shift = Math.max(4 - left, Math.min(0, W - 4 - (left + tw)))
      lx += shift
      const x0 = left + shift
      const baseline = n.y! + c.dy
      const box = { x0: x0 - 2, y0: baseline - th + 2, x1: x0 + tw + 2, y1: baseline + 3 }
      let score = ci * 4 // 同等情况下偏好「上」
      for (let k = 0; k < nodes.length; k++) if (nodes[k] !== n) score += overlap(box, obstacles[k])
      for (const p of placed) score += overlap(box, p) * 1.5
      if (box.y0 < 2 || box.y1 > H - 2) score += 1e4
      score += Math.abs(shift) * 0.5
      if (!best || score < best.score) best = { p: { x: lx - n.x!, y: c.dy, anchor: c.anchor }, box, score }
    })
    const b = best as { p: LabelPlacement; box: Box } | null
    if (b) {
      placed.push(b.box)
      result.set(n.id, b.p)
    }
  }
  return result
}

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
  /** 需要为曲名预留碰撞空间的曲目（当前曲目） */
  const labeledRef = useRef<string | null>(null)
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
        .force('charge', forceManyBody<GNode>().strength((d) => (d.kind === 'motif' ? -240 : -60)))
        // 圆形碰撞只做粗分离（半径取胶囊半高，避免宽胶囊在纵向被过度推开），精确的防重叠交给矩形碰撞
        .force('collide', forceCollide<GNode>().radius((d) => (d.kind === 'motif' ? PILL_HH + 4 : DOT_R + 2)).strength(0.6))
        .force('box', forceBoxCollide(labeledRef))
        .alphaDecay(0.03)
      sim.on('tick', () => {
        // 包围盒夹在画布内：胶囊、当前曲目连同曲名都不会被 SVG 边缘裁切
        const { w: W, h: H } = sizeRef.current
        for (const n of graph.nodes) {
          const { hw, hh } = halfExtents(n, labeledRef.current)
          const minX = Math.min(PAD + hw, W / 2)
          const minY = Math.min(PAD + hh, H / 2)
          n.x = Math.max(minX, Math.min(W - minX, n.x!))
          n.y = Math.max(minY, Math.min(H - minY, n.y!))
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

  // —— 当前曲目变化：为它的曲名预留空间，轻微加热模拟让邻居让位 ——
  useEffect(() => {
    const id = activeSongId && graph.byId.has(activeSongId) ? activeSongId : null
    if (labeledRef.current === id) return
    labeledRef.current = id
    simRef.current?.alpha(0.3).restart()
  }, [activeSongId, graph])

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

  // —— 曲名标签避让（每帧按当前坐标重新挑位置；节点数量很少，开销可忽略） ——
  const labelPos =
    size.w > 0 && graph.nodes[0].x != null
      ? placeLabels(
          graph.nodes,
          graph.nodes.filter((n) => n.kind === 'song' && (litNodes.has(n.id) || hoverSong === n.id)),
          size.w,
          size.h,
          activeSongId,
        )
      : null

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

          {/* 曲名标签：单独一层画在最上面，不被意象胶囊压住 */}
          <g className="pointer-events-none">
            {graph.nodes.map((n) => {
              const lp = labelPos?.get(n.id)
              if (!lp) return null
              return (
                <text
                  key={n.id}
                  x={n.x! + lp.x}
                  y={n.y! + lp.y}
                  textAnchor={lp.anchor}
                  fontSize={SONG_FONT}
                  opacity={dimOthers && !litNodes.has(n.id) ? 0.6 : 1}
                  style={{ fill: n.color ?? 'var(--color-both)', stroke: 'var(--color-deep)' }}
                  strokeWidth={3}
                  paintOrder="stroke"
                  className="font-serif"
                  lang="ja"
                >
                  {n.label}
                </text>
              )
            })}
          </g>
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
