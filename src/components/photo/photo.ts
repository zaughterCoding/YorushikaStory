// 实景图共用工具：本地路径拼接、坐标角标、外链，以及全局灯箱状态。
import { create } from 'zustand'
import type { Location, LocationPhoto } from '../../types'

export const REPO_URL = 'https://github.com/zaughterCoding/YorushikaArchive'

/** 本地 WebP 的完整地址：BASE_URL 在 GitHub Pages（base: './'）与本地开发下都正确 */
export const photoSrc = (photo: LocationPhoto) => `${import.meta.env.BASE_URL}${photo.url.replace(/^\/+/, '')}`

/** 有可用实景图时返回 photo，否则 null（缺省 / null 一视同仁） */
export const photoOf = (loc: Location | null | undefined) => (loc?.photo?.url ? loc.photo : null)

const dms = (v: number, pos: string, neg: string) => `${Math.abs(v).toFixed(4)}° ${v >= 0 ? pos : neg}`

/** 角标用的英文地名：取 nameEn 最后一个逗号段（如 "Visby"），否则回退到区域 */
export function placeLabel(loc: Location) {
  const parts = loc.nameEn.split(',')
  const last = parts.length > 1 ? parts[parts.length - 1].replace(/\(.*?\)/g, '').trim() : ''
  return (last || (loc.region === 'Other' ? 'Sweden' : loc.region)).toUpperCase()
}

/** 如 "57.6443° N, 18.2994° E · VISBY" */
export const coordLabel = (loc: Location) => `${dms(loc.lat, 'N', 'S')}, ${dms(loc.lng, 'E', 'W')} · ${placeLabel(loc)}`

export const googleMapsUrl = (loc: Location) => `https://www.google.com/maps/search/?api=1&query=${loc.lat},${loc.lng}`

/** 优先当前曲目（若属于此地），否则此地第一首关联曲 */
export const pickLocationSong = (loc: Location, activeSongId: string | null) =>
  activeSongId && loc.relatedSongIds.includes(activeSongId) ? activeSongId : (loc.relatedSongIds[0] ?? null)

interface LightboxState {
  locationId: string | null
  open: (locationId: string) => void
  close: () => void
}

/** 全局灯箱：任意视图都可唤起，<PhotoLightbox /> 在 App 根部只挂载一次 */
export const useLightboxStore = create<LightboxState>((set) => ({
  locationId: null,
  open: (locationId) => set({ locationId }),
  close: () => set({ locationId: null }),
}))
