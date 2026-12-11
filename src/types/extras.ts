// Part 6 · 拾遗馆：未收录进专辑的单曲、影视联动与致敬翻唱（src/data/arcs/extras/*.json）
import type { BaseSong } from './index'

/**
 * 单曲类别：致敬翻唱企划 / 动画联动单曲 / 剧场版（影视・CM）主题曲 / 独立新单（无联动的原创单曲）。
 * standalone 目前尚无数据，单曲架的筛选栏暂不显示「独立新单」，补入数据后自动出现。
 */
export type ExtraCategory = 'tribute_cover' | 'anime_tiein' | 'drama_movie' | 'standalone'

/** 联动 / 致敬的出处卡片 */
export interface ExtraTieIn {
  workTitleJa: string
  workTitleZh: string
  /** 在出处作品中的角色，如「TV 动画片头曲（OP）」「致敬合辑收录曲」 */
  roleZh: string
  connectionZh: string
}

export interface ExtraSong extends BaseSong {
  arc: 'extras'
  /** 拾遗单曲不属于任何专辑，统一为 'extras'，界面显示为「拾遗单曲」 */
  album: 'extras'
  /** 发行日期 YYYY-MM-DD；单曲架按此排序，trackNumber 与之同序 */
  releaseDate: string
  year: number
  category: ExtraCategory
  categoryLabelZh: string
  /** 歌词切片；空字符串 = 尚未补录（界面不渲染） */
  quoteJa: string
  quoteZh: string
  /** 联动 / 致敬出处；独立新单为 null */
  tieIn: ExtraTieIn | null
  /** 唱片内页式的策展短评 */
  linerNoteZh: string
  /** 黑胶封套三色：[底色, 主色, 点缀色]，均为 #RRGGBB */
  sleevePalette: [string, string, string]
  /** 篇章内的呼应曲目 */
  relatedSongIds: string[]
}

/** Part 6 展厅的三个子视图：黑胶试听 / 联动与出处 / 发行年表 */
export type ExtrasViewId = 'listening' | 'origins' | 'chronology'
