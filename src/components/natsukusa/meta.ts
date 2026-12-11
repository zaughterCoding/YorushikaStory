// Part 1 共享常量：胶卷标识色、互文类型标签、胶片颗粒纹理。
import type { IntertextType, Intertextuality, NatsuRoll } from '../../types'
import { natsuSongById } from '../../data'

/** 胶卷标识色（CSS 变量，随主题切换）：Roll 01 晴空夏青 / Roll 02 夕阳暖橘 */
export const ROLL_COLOR: Record<NatsuRoll, string> = {
  'roll-01': 'var(--roll-01)',
  'roll-02': 'var(--roll-02)',
}

export const rollColorOf = (songId: string) => ROLL_COLOR[natsuSongById.get(songId)?.roll ?? 'roll-01']

export const INTERTEXT_TYPE_LABEL: Record<IntertextType, string> = {
  literature: '文学原型',
  both: '跨篇章回收 × 文学原型',
  song_echo: '曲目互文',
  classical_homage: '古典致敬',
  tie_in: '影视联动',
  tribute: '致敬翻唱',
  cross_arc: '跨篇章谱系',
}

/** 条目是否是指向 Part 2~5 的跨篇章伏笔 */
export const isCrossArc = (i: Intertextuality) => i.arc === 'cross-arc'

/** 条目的展示类型标签：跨篇章条目统一称「跨篇章伏笔」 */
export const intertextLabel = (i: Intertextuality) =>
  isCrossArc(i) ? (i.literature ? '跨篇章伏笔 × 文学原型' : '跨篇章伏笔') : INTERTEXT_TYPE_LABEL[i.type]

/** 反转片颗粒：SVG 噪点（overlay 叠在 filmTone 渐变上） */
export const FILM_GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E\")"

/** 反转片画面：filmTone 两色构成的柔和天光渐变 */
export const filmFace = ([base, main]: [string, string]) =>
  `radial-gradient(120% 90% at 78% 18%, color-mix(in oklab, ${base} 85%, white) 0%, transparent 55%), linear-gradient(160deg, ${base} 0%, color-mix(in oklab, ${base} 55%, ${main}) 48%, ${main} 100%)`
