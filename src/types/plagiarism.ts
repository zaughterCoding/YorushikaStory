// Part 3 · 盗作与创作：卡带 A/B 面曲目与小说章节档案（src/data/arcs/plagiarism/*.json）
import type { BaseSong } from './index'

/** 卡带面：A =《盗作》，B =《創作》 */
export type TapeSide = 'A' | 'B'

/** 曲目叙述视角：音乐小偷 / 旁白 */
export type PlagiarismPerspective = 'thief' | 'narrator'

/** 章节叙述视角：另含「少年」 */
export type ChapterPerspective = PlagiarismPerspective | 'boy'

export interface PlagiarismSong extends BaseSong {
  arc: 'plagiarism'
  /** 'plagiarism'（盗作）| 'creation'（創作） */
  album: 'plagiarism' | 'creation'
  side: TapeSide
  perspective: PlagiarismPerspective
  chapterIds: string[]
  /** 篇章内的呼应曲目（单向） */
  relatedSongIds: string[]
}

export interface PlagiarismChapter {
  id: string
  arc: 'plagiarism'
  side: TapeSide
  /** 叙事顺序，时代轴按此排序 */
  order: number
  /** 时代标签，如「幼年期」「朱夏期 / 相遇」 */
  eraLabel: string
  perspective: ChapterPerspective
  titleJa: string
  titleZh: string
  /** 小说原文摘录；空字符串 = 暂无可核实的原文（阅读器不渲染摘录块） */
  excerptJa: string
  summaryZh: string
  relatedSongIds: string[]
  /** 前后呼应章节（双向） */
  echoChapterIds: string[]
}

/** Part 3 展厅的三个子视图 */
export type PlagiarismViewId = 'tape' | 'sources' | 'tracks'
