// Part 6 · 拾遗馆 的展厅状态：子视图、单曲分类筛选、意象聚焦、考据筛选与拾遗导览。
// 与 Part 1~5 的 store 分离；「当前曲目」写回 useArchiveStore.activeSongId，让全局播放器跨篇章共用。
import { create } from 'zustand'
import { extraSongById, extraSongs } from '../data'
import { extrasTourStops } from '../data/arcs/extras/tourStops'
import type { ExtraCategory, ExtrasViewId } from '../types'
import { useArchiveStore } from './useArchiveStore'
import { usePlayerStore } from './usePlayerStore'

export const EXTRAS_VIEWS: ExtrasViewId[] = ['listening', 'origins', 'chronology']
export const isExtrasView = (v: string | undefined): v is ExtrasViewId => !!v && (EXTRAS_VIEWS as string[]).includes(v)

/** 单曲架筛选：全部 / 某一分类 */
export type ExtrasCrateFilter = 'all' | ExtraCategory
/** 「联动与出处」筛选：全部 / 文学原型 / 影视动画联动 / 致敬与跨篇 */
export type ExtrasOriginFilter = 'all' | 'literature' | 'tie_in' | 'tribute_cross'

/** 进入展厅时默认放上唱机的单曲：最新一张 */
export const EXTRAS_DEFAULT_SONG_ID = extraSongs[extraSongs.length - 1].id

interface ExtrasState {
  view: ExtrasViewId
  crateFilter: ExtrasCrateFilter
  /** 意象：选中（持久）与悬停（瞬时）分离 */
  selectedMotifId: string | null
  hoveredMotifId: string | null
  /** 「黑胶试听」的意象星图抽屉（默认收起，保持唱片行的留白） */
  motifDrawerOpen: boolean
  originFilter: ExtrasOriginFilter
  /** 拾遗导览：当前站序号；null = 未在导览 */
  tourIndex: number | null

  setView: (view: ExtrasViewId) => void
  setCrateFilter: (f: ExtrasCrateFilter) => void
  /** 把单曲放上唱机：设为全局当前曲目；若被分类筛选挡住则放开筛选 */
  focusSong: (id: string) => void
  selectMotif: (id: string | null) => void
  hoverMotif: (id: string | null) => void
  setMotifDrawerOpen: (open: boolean) => void
  /** 从其他子视图跳回「黑胶试听」并放上某张单曲 */
  showOnTurntable: (id: string) => void
  setOriginFilter: (f: ExtrasOriginFilter) => void
  /** 拾遗导览：开始 / 跳到某站 / 结束（背后的唱机同步放上本站单曲） */
  startTour: () => void
  goTourStop: (index: number) => void
  endTour: () => void
}

/** 当前筛选下单曲架上的单曲（按发行日期） */
export const crateFor = (f: ExtrasCrateFilter) => (f === 'all' ? extraSongs : extraSongs.filter((s) => s.category === f))

export const useExtrasStore = create<ExtrasState>()((set, get) => ({
  view: 'listening',
  crateFilter: 'all',
  selectedMotifId: null,
  hoveredMotifId: null,
  motifDrawerOpen: false,
  originFilter: 'all',
  tourIndex: null,

  setView: (view) => set({ view }),
  setCrateFilter: (crateFilter) => {
    set({ crateFilter })
    // 当前单曲被筛掉时，落到该分类的第一张
    const cur = extraSongById.get(useArchiveStore.getState().activeSongId ?? '')
    const list = crateFor(crateFilter)
    if (list.length && (!cur || !list.includes(cur))) get().focusSong(list[0].id)
  },
  focusSong: (id) => {
    const song = extraSongById.get(id)
    if (!song) return
    const { crateFilter } = get()
    if (crateFilter !== 'all' && crateFilter !== song.category) set({ crateFilter: 'all' })
    if (useArchiveStore.getState().activeSongId !== id) useArchiveStore.getState().selectSong(id)
  },
  selectMotif: (id) => set((s) => ({ selectedMotifId: id && s.selectedMotifId === id ? null : id })),
  hoverMotif: (hoveredMotifId) => set({ hoveredMotifId }),
  setMotifDrawerOpen: (motifDrawerOpen) => set({ motifDrawerOpen }),
  showOnTurntable: (id) => {
    set({ view: 'listening' })
    get().focusSong(id)
  },
  setOriginFilter: (originFilter) => set({ originFilter }),
  startTour: () => get().goTourStop(0),
  goTourStop: (index) => {
    const i = Math.max(0, Math.min(extrasTourStops.length - 1, index))
    set({ tourIndex: i })
    get().showOnTurntable(extrasTourStops[i].songId)
  },
  endTour: () => set({ tourIndex: null }),
}))

/** 意象聚焦：悬停优先于选中 */
export function useExtrasMotifFocus() {
  const hovered = useExtrasStore((s) => s.hoveredMotifId)
  const selected = useExtrasStore((s) => s.selectedMotifId)
  return hovered ?? selected
}

/** 订阅版：Part 6 当前曲目；全局当前曲目不属于 Part 6 时回退为最新单曲 */
export function useExtrasActiveSongId() {
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  return activeSongId && extraSongById.has(activeSongId) ? activeSongId : EXTRAS_DEFAULT_SONG_ID
}

/** 一键播放 / 暂停：放上唱机；已挂载本地音频则切换播放，否则打开播放器挂载音源 */
export function toggleExtraSong(id: string) {
  useExtrasStore.getState().focusSong(id)
  const { tracks, loadedSongId, playSong, toggle } = usePlayerStore.getState()
  if (tracks[id]) {
    if (loadedSongId === id) void toggle()
    else void playSong(id)
  } else useArchiveStore.getState().setPlayerOpen(true)
}

/** 某曲目是否正在播放（本地音频） */
export const useExtraPlaying = (id: string) => usePlayerStore((s) => s.playing && s.loadedSongId === id)
