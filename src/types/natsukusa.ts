// Part 1 · 夏草与败犬：两张迷你专辑的曲目与夏日胶片场景（src/data/arcs/natsukusa/*.json）
import type { BaseSong } from './index'

/** 两卷胶片：Roll 01《夏草が邪魔をする》/ Roll 02《負け犬にアンコールはいらない》 */
export type NatsuRoll = 'roll-01' | 'roll-02'

/** 专辑 id：natsukusa = 夏草が邪魔をする（2017），makeinu = 負け犬にアンコールはいらない（2018） */
export type NatsuAlbum = 'natsukusa' | 'makeinu'

export interface NatsuSong extends BaseSong {
  arc: 'natsukusa'
  album: NatsuAlbum
  roll: NatsuRoll
  /** 胶片帧号，两卷连续编号：01A … 16A */
  frameCode: string
  /** 代表歌词切片；空字符串 = 尚未补录。纯音乐只填 quoteZh（括注的听感描述） */
  quoteJa: string
  quoteZh: string
  /** 所属胶片场景（scene-p1-*），与场景的 relatedSongIds 双向对应 */
  sceneIds: string[]
  /** 胶片色调：[底色, 主色] */
  filmTone: [string, string]
  /** 篇章内的呼应曲目 */
  relatedSongIds: string[]
}

/** 场景指向后续篇章的伏笔回声 */
export interface NatsuFutureEcho {
  targetArc: string
  targetSongId: string
  noteZh: string
}

/** 一格 35mm 胶片场景切片 */
export interface NatsuScene {
  id: string
  arc: 'natsukusa'
  roll: NatsuRoll
  order: number
  /** 胶片边缘的时间戳标签，如「JULY · 午后夏阴」 */
  timeStampLabel: string
  titleJa: string
  titleZh: string
  /** 歌词摘录；空字符串 = 无摘录（界面不渲染） */
  excerptJa: string
  excerptZh: string
  summaryZh: string
  relatedSongIds: string[]
  futureEcho: NatsuFutureEcho | null
}

/** Part 1 展厅的三个子视图：胶片放映 / 意象萌芽 / 双专胶卷 */
export type NatsuViewId = 'projector' | 'origins' | 'rolls'
