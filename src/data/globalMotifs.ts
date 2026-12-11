// 全宇宙意象星图：把六间展厅各自的意象图谱按 motif.id 合并，追踪同一意象在 2017–2026 间的语义流变。
// 篇章顺序按发行年代（Part 01 → Part 06），与首页六展厅一致。
import { arcById, type ArcMeta } from '../config/arcs'
import type { MotifGraph } from '../types'
import {
  type AnySong,
  extraMotifGraph,
  gentouMotifGraph,
  motifGraph,
  natsuMotifGraph,
  nininMotifGraph,
  plagMotifGraph,
  songsInArc,
} from './index'

/** 六间展厅的意象图谱，按年代排列 */
const ARC_GRAPHS: ReadonlyArray<readonly [string, MotifGraph]> = [
  ['natsukusa', natsuMotifGraph],
  ['amy-elma', motifGraph],
  ['plagiarism', plagMotifGraph],
  ['gentou', gentouMotifGraph],
  ['nininshou', nininMotifGraph],
  ['extras', extraMotifGraph],
]

/** 星图的六条年代轨道（与 ARC_GRAPHS 同序） */
export const universeArcs: ArcMeta[] = ARC_GRAPHS.map(([id]) => {
  const arc = arcById.get(id)
  if (!arc) throw new Error(`Unknown arc in universe constellation: ${id}`)
  return arc
})

export interface MotifAppearance {
  arcId: string
  arcTitleZh: string
  arcPart: number
  years: string
  /** 亮色主题强调色；深色主题见 accentColorDark */
  accentColor: string
  accentColorDark: string
  /** 该意象在这间展厅里的释义（体现跨年代的语义流变） */
  descriptionZh: string
  songs: AnySong[]
}

export interface GlobalMotif {
  id: string
  labelJa: string
  labelZh: string
  arcCount: number
  totalWeight: number
  totalSongs: number
  /** 按年代排列的出现记录 */
  appearances: MotifAppearance[]
}

const merged = new Map<string, GlobalMotif>()

for (const [i, [, graph]] of ARC_GRAPHS.entries()) {
  const arc = universeArcs[i]
  const arcSongs = songsInArc(arc.id)
  for (const node of graph.nodes) {
    const songs = arcSongs.filter((s) => s.motifIds.includes(node.id))
    let m = merged.get(node.id)
    if (!m) {
      m = { id: node.id, labelJa: node.labelJa, labelZh: node.labelZh, arcCount: 0, totalWeight: 0, totalSongs: 0, appearances: [] }
      merged.set(node.id, m)
    }
    m.arcCount += 1
    m.totalWeight += node.weight
    m.totalSongs += songs.length
    m.appearances.push({
      arcId: arc.id,
      arcTitleZh: arc.titleZh,
      arcPart: arc.partNumber,
      years: arc.years,
      accentColor: arc.accentColorLight,
      accentColorDark: arc.accentColorDark,
      descriptionZh: node.descriptionZh,
      songs,
    })
  }
}

/** 出现在 ≥ 2 间展厅的母题：按跨越展厅数降序，其次按曲目总数降序 */
export const globalCrossArcMotifs: GlobalMotif[] = [...merged.values()]
  .filter((m) => m.arcCount >= 2)
  .sort((a, b) => b.arcCount - a.arcCount || b.totalSongs - a.totalSongs || b.totalWeight - a.totalWeight)

export const globalMotifById: ReadonlyMap<string, GlobalMotif> = new Map(globalCrossArcMotifs.map((m) => [m.id, m]))

/** 星图默认选中：跨越展厅最多、曲目最多的母题 */
export const DEFAULT_UNIVERSE_MOTIF_ID: string = globalCrossArcMotifs[0]?.id ?? 'motif-summer'
