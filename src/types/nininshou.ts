// Part 5 · 二人称：专辑《二人称》的曲目与往来书简（src/data/arcs/nininshou/*.json）
import type { BaseSong } from './index'

/** 叙事四幕：序章与初识 / 诗稿与引用 / 裂痕与悬疑 / 终章与回响 */
export type NininAct = 'act-1' | 'act-2' | 'act-3' | 'act-4'

/** 叙述视角：少年 / 先生 / 对答 */
export type NininPerspective = 'boy' | 'sensei' | 'dialogue'

export interface NininSong extends BaseSong {
  arc: 'nininshou'
  album: 'nininshou'
  act: NininAct
  actLabelZh: string
  perspective: NininPerspective
  /** 所属书简（env-nininshou-*），与书简的 relatedSongIds 双向对应 */
  correspondenceIds: string[]
  /** 篇章内的呼应曲目 */
  relatedSongIds: string[]
}

/** 少年寄出的诗稿 */
export interface BoySubmission {
  /** 诗稿摘录；空字符串 = 尚未补录（界面不渲染） */
  excerptJa: string
  excerptZh: string
  summaryZh: string
}

/** 先生的红笔添削：圈出原句并附批语 */
export interface RedPenNote {
  targetPhrase: string
  commentZh: string
}

export interface SenseiCorrection {
  replySummaryZh: string
  redPenNotes: RedPenNote[]
}

/** 跨篇章回响：指向 Part 2~4 的某首曲目 */
export interface CrossArcRef {
  targetArc: string
  targetSongId: string
  noteZh: string
}

/** 一组往来书简：少年来信 + 先生回信 */
export interface Correspondence {
  id: string
  arc: 'nininshou'
  order: number
  act: NininAct
  envelopeLabel: string
  postmarkLabel: string
  titleJa: string
  titleZh: string
  boySubmission: BoySubmission
  senseiCorrection: SenseiCorrection
  relatedSongIds: string[]
  /** 专内前后呼应的书简（双向） */
  echoEnvelopeIds: string[]
  crossArcRef: CrossArcRef | null
}

/** Part 5 展厅的三个子视图：书简与原稿 / 引用与互文 / 全曲目目录 */
export type NininViewId = 'letters' | 'quotes' | 'tracks'
