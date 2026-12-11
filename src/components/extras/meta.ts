// Part 6 共享常量：单曲架筛选、封套墨色与编号。
import { EXTRA_CATEGORIES, EXTRA_CATEGORY_LABEL, extraSongs } from '../../data'
import type { ExtrasCrateFilter } from '../../store/useExtrasStore'
import type { ExtraSong } from '../../types'

/**
 * 单曲架筛选胶囊：全部 + 有单曲的分类。
 * 0 张的分类（如目前的「独立新单」standalone）不出现在筛选栏里，等数据补入后自动显示。
 */
export const CRATE_FILTERS: { id: ExtrasCrateFilter; label: string; count: number }[] = [
  { id: 'all', label: '全部', count: extraSongs.length },
  ...EXTRA_CATEGORIES.map((c) => ({ id: c, label: EXTRA_CATEGORY_LABEL[c].short, count: extraSongs.filter((s) => s.category === c).length })).filter(
    (f) => f.count > 0,
  ),
]

/** 相对亮度（WCAG），用于在封套底色上挑选可读的墨色 */
export function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16)
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2]
}

/** 封套上的文字墨色：浅底用近黑，深底用米白 */
export const inkOn = (hex: string) => (luminance(hex) > 0.36 ? '#1a1b1e' : '#f4f3ef')

/** 唱片行编号：YE-01 … */
export const catalogNo = (s: ExtraSong) => `YE-${String(s.trackNumber).padStart(2, '0')}`

/** 圆标颜色：取封套主色；主色过浅时退回点缀色，保证在黑胶上可辨 */
export const labelColor = (s: ExtraSong) => {
  const [, main, dot] = s.sleevePalette
  return luminance(main) > 0.7 ? dot : main
}
