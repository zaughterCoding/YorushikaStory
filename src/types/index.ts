// 数据契约：与 src/data/arcs/<arcId>/*.json 一一对应。
// 所有核心实体都带 arc 字段，为扩展至夜鹿全专辑（多故事线）预留。

/** 故事线标识。v1.0 仅 amy-elma，后续可扩展其他专辑叙事线 */
export type ArcId = 'amy-elma' | (string & {})

/** 叙事视角：艾米（暖金）/ 艾尔玛（透明青） */
export type Perspective = 'amy' | 'elma'

export interface Song {
  id: string
  arc: ArcId
  album: string
  perspective: Perspective
  trackNumber: number
  titleJa: string
  titleZh: string
  isInstrumental: boolean
  storySummaryZh: string
  locationIds: string[]
  motifIds: string[]
  bilibiliBvid: string | null
  /** 合集视频中的分 P 序号（从 1 开始），缺省为 1 */
  bilibiliPage?: number
  youtubeId: string | null
  pairedSongId: string | null
}

export type LocationConfidence = 'verified' | 'assumed' | 'speculative'

/** 地点实景图（本地 WebP，存放于 public/images/locations/） */
export interface LocationPhoto {
  /** 相对 BASE_URL 的路径，如 "images/locations/loc-visby-ringmuren.webp" */
  url: string
  /** 简短画面说明 */
  captionZh?: string
  /** 摄影师 / 来源署名，如 "Photo by XXX / Wikimedia Commons" */
  credit: string
  /** 开源协议，如 "CC BY-SA 4.0" | "CC0" | "Public Domain" */
  license: string
  /** 原图来源页链接 */
  sourceUrl?: string
}

export interface Location {
  id: string
  arc: ArcId
  nameEn: string
  nameZh: string
  region: string
  lat: number
  lng: number
  confidence: LocationConfidence
  visitedBy: Perspective[]
  significanceZh: string
  relatedSongIds: string[]
  photoHintZh: string
  /** 实景图；null = 明确无图（抽象节点或未匹配到合规图片），缺省同 null */
  photo?: LocationPhoto | null
}

export interface Letter {
  id: string
  arc: ArcId
  author: Perspective
  /** 全局叙事顺序，时间轴按此排序 */
  order: number
  dateLabel: string
  titleJa: string
  titleZh: string
  locationId: string | null
  excerptJa: string
  summaryZh: string
  relatedSongIds: string[]
  /** 另一视角的呼应篇目（可多篇） */
  echoLetterIds: string[]
}

export type IntertextType = 'song_echo' | 'literature' | 'both'

export interface SongReference {
  songId: string
  lyricJa: string
  lyricZh: string
  timestampSec: number | null
}

export interface LiteratureSource {
  author: string
  workTitle: string
  originalQuote: string
  connectionZh: string
}

export interface Intertextuality {
  id: string
  arc: ArcId
  type: IntertextType
  titleZh: string
  /** 多对多：关联曲目切片，数量不限于两首 */
  references: SongReference[]
  literature: LiteratureSource | null
  analysisZh: string
  motifIds: string[]
}

export type MotifCategory = 'season' | 'color' | 'object' | 'concept' | 'emotion'

export interface MotifNode {
  id: string
  labelJa: string
  labelZh: string
  category: MotifCategory
  descriptionZh: string
  weight: number
}

/** 异构图连线：source/target 可以是意象 id，也可以是曲目 id */
export interface MotifLink {
  source: string
  target: string
  relationZh: string
}

export interface MotifGraph {
  nodes: MotifNode[]
  links: MotifLink[]
}

/** 顶部导航的四个视图 */
export type ViewId = 'letters' | 'intertext' | 'pilgrimage' | 'archive'
