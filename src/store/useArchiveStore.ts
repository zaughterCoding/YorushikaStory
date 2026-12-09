// 全局状态：以「当前书信」为叙事游标，联动曲目 / 地点 / 视角 / 意象高亮。
import { create } from 'zustand'
import { letterById, letters, locationById, songById } from '../data'
import type { Perspective, ViewId } from '../types'

/** 视角过滤：单线或双线并置 */
export type PerspectiveFilter = Perspective | 'both'
export type PlayerMode = 'bilibili' | 'local'

interface ArchiveState {
  // —— 导航 ——
  view: ViewId
  perspective: PerspectiveFilter

  // —— 叙事焦点 ——
  activeLetterId: string
  activeSongId: string | null
  activeLocationId: string | null
  activeIntertextId: string | null

  // —— 意象高亮：选中（持久）与悬停（瞬时）分离 ——
  selectedMotifId: string | null
  hoveredMotifId: string | null

  // —— 播放器 ——
  playerOpen: boolean
  playerMode: PlayerMode

  // —— actions ——
  setView: (view: ViewId) => void
  setPerspective: (p: PerspectiveFilter) => void
  selectLetter: (id: string) => void
  /** 时间轴按书信序号（0-based）定位 */
  setTimelineIndex: (index: number) => void
  stepTimeline: (delta: number) => void
  selectSong: (id: string | null) => void
  selectLocation: (id: string | null) => void
  selectIntertext: (id: string | null) => void
  selectMotif: (id: string | null) => void
  hoverMotif: (id: string | null) => void
  setPlayerOpen: (open: boolean) => void
  setPlayerMode: (mode: PlayerMode) => void
}

const firstLetter = letters[0]

/** 由书信推导出的联动焦点 */
function focusFromLetter(id: string) {
  const letter = letterById.get(id)
  if (!letter) return {}
  return {
    activeLetterId: letter.id,
    activeSongId: letter.relatedSongIds[0] ?? null,
    activeLocationId: letter.locationId,
  }
}

export const useArchiveStore = create<ArchiveState>()((set, get) => ({
  view: 'letters',
  perspective: 'both',
  activeLetterId: firstLetter.id,
  activeSongId: firstLetter.relatedSongIds[0] ?? null,
  activeLocationId: firstLetter.locationId,
  activeIntertextId: null,
  selectedMotifId: null,
  hoveredMotifId: null,
  playerOpen: false,
  playerMode: 'bilibili',

  setView: (view) => set({ view }),
  setPerspective: (perspective) => set({ perspective }),

  selectLetter: (id) => set(focusFromLetter(id)),

  setTimelineIndex: (index) => {
    const clamped = Math.max(0, Math.min(letters.length - 1, Math.round(index)))
    set(focusFromLetter(letters[clamped].id))
  },

  stepTimeline: (delta) => {
    const i = letters.findIndex((l) => l.id === get().activeLetterId)
    get().setTimelineIndex(i + delta)
  },

  selectSong: (id) => {
    if (!id) return set({ activeSongId: null })
    const song = songById.get(id)
    if (!song) return
    // 若当前地点不在该曲取景地内，切到该曲第一个取景地
    const loc = get().activeLocationId
    set({
      activeSongId: id,
      activeLocationId: loc && song.locationIds.includes(loc) ? loc : (song.locationIds[0] ?? loc),
    })
  },

  selectLocation: (id) => {
    if (!id || !locationById.has(id)) return set({ activeLocationId: null })
    set({ activeLocationId: id })
  },

  selectIntertext: (activeIntertextId) => set({ activeIntertextId }),

  selectMotif: (id) => set((s) => ({ selectedMotifId: s.selectedMotifId === id ? null : id })),
  hoverMotif: (hoveredMotifId) => set({ hoveredMotifId }),

  setPlayerOpen: (playerOpen) => set({ playerOpen }),
  setPlayerMode: (playerMode) => set({ playerMode }),
}))

// ———————— 派生选择器 ————————

/** 当前时间轴索引（0-based） */
export const selectTimelineIndex = (s: ArchiveState) =>
  letters.findIndex((l) => l.id === s.activeLetterId)

/** 当前叙事视角：显式过滤优先，否则取当前书信作者 */
export const selectEffectivePerspective = (s: ArchiveState): Perspective =>
  s.perspective !== 'both' ? s.perspective : (letterById.get(s.activeLetterId)?.author ?? 'amy')

/**
 * 当前需要高亮的意象集合：悬停 > 选中 > 当前曲目的意象。
 * 返回值是新数组，组件中请配合 useShallow 使用。
 */
export const selectActiveMotifIds = (s: ArchiveState): string[] => {
  if (s.hoveredMotifId) return [s.hoveredMotifId]
  if (s.selectedMotifId) return [s.selectedMotifId]
  return s.activeSongId ? (songById.get(s.activeSongId)?.motifIds ?? []) : []
}
