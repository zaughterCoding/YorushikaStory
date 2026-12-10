// Part 4 · 幻燈画廊：画集《幻燈》的曲目与文学原著档案（src/data/arcs/gentou/*.json）
import type { BaseSong } from './index'

/** 画集两章：第 1 章「夏の肖像」/ 第 2 章「踊る動物」 */
export type GentouChapter = 'summer-portrait' | 'dancing-animals'

/** 发行形态：digital = 另有数字发行；artbook_only = 仅收录于画集 */
export type GentouReleaseType = 'digital' | 'artbook_only'

/** 画框内的视觉母题（展厅渲染用） */
export type GentouVisualMotif =
  | 'sunlight'
  | 'horizon'
  | 'birds'
  | 'flowers'
  | 'snow'
  | 'moon'
  | 'flame'
  | 'prism'
  | 'wind'
  | 'waves'
  | 'shadow'
  | 'maze'

export interface GentouSong extends BaseSong {
  arc: 'gentou'
  album: 'gentou'
  chapter: GentouChapter
  releaseType: GentouReleaseType
  /** 对应的文学原著档案（lit-gentou-*），可为空 */
  literaryWorkIds: string[]
  /** 画框配色：[底色, 主色, 点缀色]，#RRGGBB */
  palette: [string, string, string]
  visualMotif: GentouVisualMotif
  /** 篇章内的呼应曲目（双向） */
  relatedSongIds: string[]
}

/** 原著所属地域：日本文学 / 世界文学 */
export type LiteraryRegion = 'japan' | 'world'

export interface LiteraryWork {
  id: string
  arc: 'gentou'
  region: LiteraryRegion
  authorZh: string
  authorOriginal: string
  workTitleZh: string
  workTitleOriginal: string
  era: string
  /** 原文引语（中文意译） */
  originalQuoteZh: string
  synopsisZh: string
  nbunaReframingZh: string
  /** 与曲目的 literaryWorkIds 双向对应 */
  relatedSongIds: string[]
  motifIds: string[]
}

/** Part 4 展厅的三个子视图：画廊漫游 / 文学书架 / 画集图鉴 */
export type GentouViewId = 'gallery' | 'library' | 'catalogue'
