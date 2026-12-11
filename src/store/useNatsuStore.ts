// Part 1 · 夏草与败犬 的展厅状态：子视图、胶卷筛选、意象聚焦与初夏胶片导览。
// 与 Part 2~5 的 store 分离；「当前曲目」写回 useArchiveStore.activeSongId，让全局播放器跨篇章共用。
import { create } from 'zustand'
import { natsuSongById, natsuSongs } from '../data'
import { natsuTourStops } from '../data/arcs/natsukusa/tourStops'
import type { NatsuRoll, NatsuViewId } from '../types'
import { useArchiveStore } from './useArchiveStore'
import { ensurePlaying, usePlayerStore } from './usePlayerStore'

export const NATSU_VIEWS: NatsuViewId[] = ['projector', 'origins', 'rolls']
export const isNatsuView = (v: string | undefined): v is NatsuViewId => !!v && (NATSU_VIEWS as string[]).includes(v)

/** 胶片轨的胶卷筛选：全部 16 帧 / Roll 01 / Roll 02 */
export type NatsuRollFilter = 'all' | NatsuRoll
/** 「意象萌芽」筛选：全部 / 跨篇章伏笔 / 文学原型 / 曲目互文 */
export type NatsuOriginFilter = 'all' | 'cross' | 'literature' | 'echo'

interface NatsuState {
  view: NatsuViewId
  rollFilter: NatsuRollFilter
  /** 意象：选中（持久）与悬停（瞬时）分离 */
  selectedMotifId: string | null
  hoveredMotifId: string | null
  /** 「胶片放映」的意象星图抽屉（默认收起，保持看片台的开阔感） */
  motifDrawerOpen: boolean
  originFilter: NatsuOriginFilter
  /** 初夏胶片导览：当前站序号；null = 未在导览 */
  tourIndex: number | null
  /** 胶片大图灯箱：正在放大欣赏的曲目；null = 关闭 */
  lightboxSongId: string | null

  setView: (view: NatsuViewId) => void
  setRollFilter: (f: NatsuRollFilter) => void
  /** 聚焦胶片帧：设为全局当前曲目；若被胶卷筛选挡住则放开筛选 */
  focusSong: (id: string) => void
  /** 在胶片轨上前后步进一帧（遵循当前胶卷筛选） */
  stepFrame: (delta: number) => void
  selectMotif: (id: string | null) => void
  hoverMotif: (id: string | null) => void
  setMotifDrawerOpen: (open: boolean) => void
  setOriginFilter: (f: NatsuOriginFilter) => void
  /** 从其他子视图跳回「胶片放映」并聚焦某一帧 */
  showInProjector: (id: string) => void
  openLightbox: (songId: string) => void
  closeLightbox: () => void
  /** 初夏胶片导览：开始 / 跳到某站 / 结束（背后的放映厅同步对准本站这一帧） */
  startTour: () => void
  goTourStop: (index: number) => void
  endTour: () => void
}

/** 当前筛选下胶片轨上的帧 */
export const framesFor = (f: NatsuRollFilter) => (f === 'all' ? natsuSongs : natsuSongs.filter((s) => s.roll === f))

export const useNatsuStore = create<NatsuState>()((set, get) => ({
  view: 'projector',
  rollFilter: 'all',
  selectedMotifId: null,
  hoveredMotifId: null,
  motifDrawerOpen: false,
  originFilter: 'all',
  tourIndex: null,
  lightboxSongId: null,

  setView: (view) => set({ view }),
  setRollFilter: (rollFilter) => {
    set({ rollFilter })
    // 当前帧被筛掉时，落到该胶卷的第一帧。
    // 全局当前曲目不属于 Part 1 时，放映窗显示的是第一帧（见 useNatsuActiveSongId），这里按同样的回退判断，
    // 避免「筛选 Roll 02，放映窗却仍是 ROLL 01 · ▶01A」的错位。
    const cur = natsuSongById.get(useArchiveStore.getState().activeSongId ?? '') ?? natsuSongs[0]
    if (rollFilter !== 'all' && cur.roll !== rollFilter) get().focusSong(framesFor(rollFilter)[0].id)
  },
  focusSong: (id) => {
    const song = natsuSongById.get(id)
    if (!song) return
    const { rollFilter } = get()
    if (rollFilter !== 'all' && rollFilter !== song.roll) set({ rollFilter: 'all' })
    if (useArchiveStore.getState().activeSongId !== id) useArchiveStore.getState().selectSong(id)
  },
  stepFrame: (delta) => {
    const frames = framesFor(get().rollFilter)
    const cur = useArchiveStore.getState().activeSongId
    const i = frames.findIndex((s) => s.id === cur)
    const next = frames[i < 0 ? 0 : Math.max(0, Math.min(frames.length - 1, i + delta))]
    if (next) get().focusSong(next.id)
  },
  selectMotif: (id) => set((s) => ({ selectedMotifId: id && s.selectedMotifId === id ? null : id })),
  hoverMotif: (hoveredMotifId) => set({ hoveredMotifId }),
  setMotifDrawerOpen: (motifDrawerOpen) => set({ motifDrawerOpen }),
  setOriginFilter: (originFilter) => set({ originFilter }),
  showInProjector: (id) => {
    set({ view: 'projector' })
    get().focusSong(id)
  },
  // 灯箱永远放大「当前帧」：打开时先把该帧设为当前曲目（必要时放开胶卷筛选），灯箱内换帧也走 stepFrame
  openLightbox: (songId) => {
    if (!natsuSongById.has(songId)) return
    get().focusSong(songId)
    set({ lightboxSongId: songId })
  },
  closeLightbox: () => set({ lightboxSongId: null }),
  startTour: () => get().goTourStop(0),
  goTourStop: (index) => {
    const i = Math.max(0, Math.min(natsuTourStops.length - 1, index))
    set({ tourIndex: i })
    get().showInProjector(natsuTourStops[i].songId)
  },
  endTour: () => set({ tourIndex: null }),
}))

// 当前曲目从外部改变（全局播放器续播 / 上一首下一首、其他篇章跳转）时，保持胶卷筛选与灯箱和它严格一致：
// 被筛掉的帧自动放开筛选；灯箱开着时跟随到新的当前帧。
useArchiveStore.subscribe((s, prev) => {
  if (s.activeSongId === prev.activeSongId) return
  const song = natsuSongById.get(s.activeSongId ?? '')
  if (!song) return
  const { rollFilter, lightboxSongId } = useNatsuStore.getState()
  const patch: Partial<Pick<NatsuState, 'rollFilter' | 'lightboxSongId'>> = {}
  if (rollFilter !== 'all' && rollFilter !== song.roll) patch.rollFilter = 'all'
  if (lightboxSongId && lightboxSongId !== song.id) patch.lightboxSongId = song.id
  if (Object.keys(patch).length) useNatsuStore.setState(patch)
})

/** 意象聚焦：悬停优先于选中 */
export function useNatsuMotifFocus() {
  const hovered = useNatsuStore((s) => s.hoveredMotifId)
  const selected = useNatsuStore((s) => s.selectedMotifId)
  return hovered ?? selected
}

/** 订阅版：Part 1 当前曲目；全局当前曲目不属于 Part 1 时回退为第一帧 */
export function useNatsuActiveSongId() {
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  return activeSongId && natsuSongById.has(activeSongId) ? activeSongId : natsuSongs[0].id
}

/** 一键播放：设为当前曲目并从 R2 播放（已在播放则不打断） */
export function playNatsuSong(id: string) {
  useNatsuStore.getState().focusSong(id)
  ensurePlaying(id)
}

/** 某曲目是否正在播放 */
export const useNatsuPlaying = (id: string) => usePlayerStore((s) => s.playing && s.loadedSongId === id)
