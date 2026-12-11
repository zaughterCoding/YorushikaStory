// Part 6 官方单曲封面：public/images/extras/<songId>.webp（由 scripts/fetch-extras-covers.mjs 生成）。
// 加载与零裂图兜底见 src/hooks/useLoadedImage.ts；返回 null 时调用方回退到 sleevePalette 几何封套。
import { asset, markImageBroken, useLoadedImage } from '../../hooks/useLoadedImage'

export const coverUrl = (songId: string) => asset(`images/extras/${songId}.webp`)

/** 返回可用的封面地址；尚未加载完成或加载失败时返回 null */
export const useCoverSrc = (songId: string) => useLoadedImage(coverUrl(songId))

export const markCoverBroken = (songId: string) => markImageBroken(coverUrl(songId))
