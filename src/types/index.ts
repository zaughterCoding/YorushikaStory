// 数据契约：与 src/data/arcs/<arcId>/*.json 一一对应。
// 所有核心实体都带 arc 字段，为扩展至夜鹿全专辑（多故事线）预留。

/** 故事线标识：与 src/config/arcs.ts 的篇章 id 对齐；'cross-arc' 用于跨篇章互文条目 */
export type ArcId = 'natsukusa' | 'amy-elma' | 'plagiarism' | 'gentou' | 'nininshou' | 'extras' | 'cross-arc' | (string & {})

/** 叙事视角：艾米（暖金）/ 艾尔玛（透明青） */
export type Perspective = 'amy' | 'elma'

/** 所有篇章曲目的公共字段：全局播放器、意象星图与互文卡片只依赖这一层 */
export interface BaseSong {
  id: string
  arc: ArcId
  album: string
  /** 篇章内的叙述视角，取值随篇章而定（Part 2：amy / elma；Part 3：thief / narrator；Part 4 画集与 Part 6 单曲无叙述视角，缺省） */
  perspective?: string
  trackNumber: number
  titleJa: string
  titleZh: string
  isInstrumental: boolean
  storySummaryZh: string
  motifIds: string[]
  bilibiliBvid: string | null
  /** 合集视频中的分 P 序号（从 1 开始），缺省为 1 */
  bilibiliPage?: number
  youtubeId: string | null
}

/** Part 2 · 时空书信的曲目 */
export interface Song extends BaseSong {
  perspective: Perspective
  locationIds: string[]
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
  /** 书信 / 日记原文摘录；空字符串 = 暂无可核实的原文（界面不渲染引号块） */
  excerptJa: string
  summaryZh: string
  relatedSongIds: string[]
  /** 另一视角的呼应篇目（可多篇） */
  echoLetterIds: string[]
}

/**
 * song_echo：曲目互文；literature：文学原型；both：曲目互文 + 文学原型；
 * classical_homage：古典乐致敬（Part 3 起，配合 classicalMusic 字段）
 */
/** Part 6 起新增：tie_in（影视联动）/ tribute（致敬翻唱）/ cross_arc（跨篇章谱系） */
export type IntertextType = 'song_echo' | 'literature' | 'both' | 'classical_homage' | 'tie_in' | 'tribute' | 'cross_arc'

export interface SongReference {
  songId: string
  lyricJa: string
  lyricZh: string
  timestampSec: number | null
  /** false = 歌词切片尚未对照官方歌词本校准（界面显示「待校对」）；缺省视为已校准或无需校准（纯音乐） */
  lyricVerified?: boolean
}

export interface LiteratureSource {
  /** Part 4 起：指向篇章内的文学原著档案（如 lit-gentou-01） */
  literaryWorkId?: string
  author: string
  workTitle: string
  /** 原文引语；null = 无可直接引用的原句（界面不渲染引号块） */
  originalQuote: string | null
  connectionZh: string
}

/** 古典乐致敬：作曲家、原作与改写 / 窃取解析 */
export interface ClassicalSource {
  composer: string
  workTitle: string
  connectionZh: string
}

export interface Intertextuality {
  id: string
  arc: ArcId
  type: IntertextType
  titleZh: string
  /** 多对多：关联曲目切片，数量不限于两首；songId 可指向其他篇章（arc = 'cross-arc'） */
  references: SongReference[]
  /** 古典乐致敬（Part 2 数据无此字段） */
  classicalMusic?: ClassicalSource | null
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

export * from './plagiarism'
export * from './gentou'
export * from './nininshou'
export * from './natsukusa'
export * from './extras'

/** Part 2 顶部导航的四个视图 */
export type ViewId = 'letters' | 'intertext' | 'pilgrimage' | 'archive'
