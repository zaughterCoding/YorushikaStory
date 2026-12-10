// 全局状态：以「当前书信」为叙事游标，联动曲目 / 地点 / 视角 / 意象高亮。
import { create } from 'zustand'
import { allSongById, letterById, letters, locationById, songById } from '../data'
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
  /** 每次显式聚焦（选书信/地点）自增，地图据此重新 flyTo，即使地点未变 */
  focusNonce: number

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
  /** 从全局入口（如意象图谱）聚焦曲目：若有书信提及该曲，时间轴同步跳转 */
  focusSong: (id: string) => void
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
  focusNonce: 0,
  selectedMotifId: null,
  hoveredMotifId: null,
  playerOpen: false,
  playerMode: 'bilibili',

  setView: (view) => set({ view }),
  setPerspective: (perspective) => {
    // 切到单一视角时，若当前书信属于另一视角，跳到它的呼应篇
    const cur = letterById.get(get().activeLetterId)
    if (perspective !== 'both' && cur && cur.author !== perspective) {
      const echo = cur.echoLetterIds.map((id) => letterById.get(id)).find((l) => l?.author === perspective)
      const target = echo ?? letters.find((l) => l.author === perspective)
      if (target) return set((s) => ({ perspective, ...focusFromLetter(target.id), focusNonce: s.focusNonce + 1 }))
    }
    set({ perspective })
  },

  selectLetter: (id) => {
    const letter = letterById.get(id)
    if (!letter) return
    // 在单一视角下选中另一视角的书信 → 自动放开为双线
    const p = get().perspective
    set((s) => ({
      ...focusFromLetter(id),
      perspective: p !== 'both' && p !== letter.author ? 'both' : p,
      focusNonce: s.focusNonce + 1,
    }))
  },

  setTimelineIndex: (index) => {
    const clamped = Math.max(0, Math.min(letters.length - 1, Math.round(index)))
    get().selectLetter(letters[clamped].id)
  },

  stepTimeline: (delta) => {
    const i = letters.findIndex((l) => l.id === get().activeLetterId)
    get().setTimelineIndex(i + delta)
  },

  selectSong: (id) => {
    if (!id) return set({ activeSongId: null })
    const song = songById.get(id)
    // 其他篇章的曲目（如 Part 3）：只切换全局「当前曲目」，不牵动 Part 2 的地点焦点
    if (!song) return allSongById.has(id) ? set({ activeSongId: id }) : undefined
    // 若当前地点不在该曲取景地内，切到该曲第一个取景地
    const loc = get().activeLocationId
    set({
      activeSongId: id,
      activeLocationId: loc && song.locationIds.includes(loc) ? loc : (song.locationIds[0] ?? loc),
    })
  },

  focusSong: (id) => {
    const song = songById.get(id)
    if (!song) return
    const cur = letterById.get(get().activeLetterId)
    if (cur?.relatedSongIds.includes(id)) return get().selectSong(id)
    const p = get().perspective
    const candidates = letters.filter((l) => l.relatedSongIds.includes(id))
    const letter = candidates.find((l) => p === 'both' || l.author === p) ?? candidates[0]
    if (!letter) return get().selectSong(id)
    get().selectLetter(letter.id)
    set({ activeSongId: id })
  },

  selectLocation: (id) => {
    const loc = id ? locationById.get(id) : undefined
    if (!id || !loc) return set({ activeLocationId: null })
    const { perspective, activeLetterId } = get()
    // 地图 → 时间轴反向联动：优先保持当前书信，否则跳到该地点的书信（当前视角优先）
    if (letterById.get(activeLetterId)?.locationId === id) return set((s) => ({ focusNonce: s.focusNonce + 1 }))
    const candidates = letters.filter((l) => l.locationId === id)
    const letter = candidates.find((l) => perspective === 'both' || l.author === perspective) ?? candidates[0]
    if (letter) return get().selectLetter(letter.id)
    // 无书信的地点：只聚焦地点，并把当前曲目切到该地点的关联曲目
    const song =
      loc.relatedSongIds.map((sid) => songById.get(sid)).find((s) => perspective === 'both' || s?.perspective === perspective) ??
      songById.get(loc.relatedSongIds[0])
    set((s) => ({ activeLocationId: id, activeSongId: song?.id ?? s.activeSongId, focusNonce: s.focusNonce + 1 }))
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
  return s.activeSongId ? (allSongById.get(s.activeSongId)?.motifIds ?? []) : []
}

/** 用户主动聚焦的意象（悬停优先于选中），不含「当前曲目默认意象」 */
export const selectFocusedMotifId = (s: ArchiveState) => s.hoveredMotifId ?? s.selectedMotifId
