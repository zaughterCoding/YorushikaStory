// 地图几何：由书信顺序生成双视角路线弧线、地点点集与区域标签。
import type { Feature, FeatureCollection, LineString, Point } from 'geojson'
import { letters, locationById, locations } from '../../data'
import type { Perspective } from '../../types'

export type LngLat = [number, number]

/** DOM 用：CSS 变量，随主题自动切换（MapLibre / Canvas 请用 theme/PALETTES） */
export const PERSPECTIVE_COLOR: Record<Perspective | 'both', string> = {
  amy: 'var(--color-amy)',
  elma: 'var(--color-elma)',
  both: 'var(--color-both)',
}

/** 卡带面强调色（Part 3）：A 面砖红 / 暗绯红，B 面古铜 / 琥珀金 */
export const SIDE_COLOR = { A: 'var(--color-side-a)', B: 'var(--color-side-b)' } as const

/** 跨篇章曲目强调色：Part 2 按视角，Part 3 按卡带面 */
/** Part 5 叙述视角：少年（青墨绿，amy 位）/ 先生（朱砂红，elma 位）/ 对答 */
const NININ_PERSPECTIVE_COLOR: Record<string, string> = { boy: PERSPECTIVE_COLOR.amy, sensei: PERSPECTIVE_COLOR.elma, dialogue: PERSPECTIVE_COLOR.both }

/** 曲目标识色：Part 3 按卡带面，Part 4 取画作主色（palette[1]），其余按叙述视角（含 Part 5 的少年 / 先生 / 对答） */
export const songColor = (s: { perspective?: string; side?: 'A' | 'B'; palette?: readonly string[] }) =>
  s.side
    ? SIDE_COLOR[s.side]
    : s.palette
      ? s.palette[1]
      : (PERSPECTIVE_COLOR[s.perspective as Perspective] ?? NININ_PERSPECTIVE_COLOR[s.perspective ?? ''] ?? PERSPECTIVE_COLOR.both)

/** 瑞典南部叙事范围（全景视角） */
export const OVERVIEW_BOUNDS: [LngLat, LngLat] = [
  [12.6, 55.25],
  [19.7, 59.75],
]

/** 某视角的路线站点：按书信 order 排列，跳过无地点书信（如艾米启程于日本） */
export function routeStops(author: Perspective) {
  return letters
    .filter((l) => l.author === author && l.locationId)
    .map((l) => {
      const loc = locationById.get(l.locationId!)!
      return { letterId: l.id, order: l.order, locationId: loc.id, coord: [loc.lng, loc.lat] as LngLat }
    })
}

/**
 * 两点间的二次贝塞尔弧线。在「经度 × cos(纬度)」的近似平面中计算，避免高纬度下弧线被压扁。
 * bend > 0 向行进方向左侧弯，< 0 向右侧弯 —— 两条视角路线用相反符号，重叠段自然分开。
 */
export function arc(a: LngLat, b: LngLat, bend: number, steps = 48): LngLat[] {
  const k = Math.cos((((a[1] + b[1]) / 2) * Math.PI) / 180)
  const ax = a[0] * k
  const bx = b[0] * k
  const dx = bx - ax
  const dy = b[1] - a[1]
  const dist = Math.hypot(dx, dy)
  if (dist < 1e-9) return [a, b]
  const cx = (ax + bx) / 2 + (-dy / dist) * dist * bend
  const cy = (a[1] + b[1]) / 2 + (dx / dist) * dist * bend
  const pts: LngLat[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const u = 1 - t
    const x = u * u * ax + 2 * u * t * cx + t * t * bx
    const y = u * u * a[1] + 2 * u * t * cy + t * t * b[1]
    pts.push([x / k, y])
  }
  return pts
}

export interface RouteProps {
  author: Perspective
  fromOrder: number
  toOrder: number
}

export function buildRoutes(): FeatureCollection<LineString, RouteProps> {
  const features: Feature<LineString, RouteProps>[] = []
  for (const [author, bend] of [
    ['amy', 0.2],
    ['elma', -0.2],
  ] as const) {
    const stops = routeStops(author)
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1]
      const b = stops[i]
      if (a.locationId === b.locationId) continue
      features.push({
        type: 'Feature',
        properties: { author, fromOrder: a.order, toOrder: b.order },
        geometry: { type: 'LineString', coordinates: arc(a.coord, b.coord, bend) },
      })
    }
  }
  return { type: 'FeatureCollection', features }
}

export interface LocationProps {
  id: string
  nameZh: string
  nameEn: string
  visitedBy: Perspective | 'both'
  confidence: string
}

export function buildLocations(): FeatureCollection<Point, LocationProps> {
  return {
    type: 'FeatureCollection',
    features: locations.map((l) => ({
      type: 'Feature',
      properties: {
        id: l.id,
        nameZh: l.nameZh,
        nameEn: l.nameEn,
        visitedBy: l.visitedBy.length > 1 ? 'both' : l.visitedBy[0],
        confidence: l.confidence,
      },
      geometry: { type: 'Point', coordinates: [l.lng, l.lat] },
    })),
  }
}

/** 低缩放级别下的区域标签（HTML 标记渲染，避免底图字体缺少 CJK 字形） */
export const REGION_LABELS: { name: string; sub?: string; coord: LngLat }[] = [
  { name: 'Stockholm', sub: '斯德哥尔摩', coord: [18.07, 59.33] },
  { name: 'Visby', sub: 'Gotland', coord: [18.29, 57.64] },
  { name: 'Fårö', coord: [19.19, 57.99] },
  { name: 'Lund', sub: '隆德', coord: [13.19, 55.705] },
  { name: 'Jönköping', sub: '延雪平', coord: [14.18, 57.78] },
  { name: 'Linköping', sub: '林雪平', coord: [15.59, 58.41] },
]

/** 由 id 生成稳定的小幅镜头偏转，让每个地点的 2.5D 视角略有不同 */
export function bearingFor(id: string) {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0
  return ((Math.abs(h) % 50) - 25) * 1
}
