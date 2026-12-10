// Part 5 · 二人称 的展厅状态：子视图、当前书简与先生の红笔批注开关。
// 与 Part 2~4 的 store 分离；「当前曲目」写回 useArchiveStore.activeSongId，让全局播放器跨篇章共用。
import { create } from 'zustand'
import { nininLetterById, nininLetterBySong, nininLetters, nininSongById, nininSongs } from '../data'
import { nininTourStops } from '../data/arcs/nininshou/tourStops'
import type { NininAct, NininViewId } from '../types'
import { useArchiveStore } from './useArchiveStore'
import { usePlayerStore } from './usePlayerStore'

export const NININ_VIEWS: NininViewId[] = ['letters', 'quotes', 'tracks']
export const isNininView = (v: string | undefined): v is NininViewId => !!v && (NININ_VIEWS as string[]).includes(v)

/** 书简队列的幕次筛选 */
export type NininActFilter = 'all' | NininAct
/** 手机端「书简与原稿」的单屏切换：原稿阅读 / 书简目录 */
export type NininMobilePane = 'read' | 'list'
/** 「引用与互文」筛选：全部 / 文学引用 / 跨篇章回响 / 曲目互文 */
export type NininQuoteFilter = 'all' | 'literature' | 'cross' | 'echo'

interface NininState {
  view: NininViewId
  /** 当前拆开的书简 */
  activeLetterId: string
  /** 先生の红笔批注（添削）：在本展厅内保持 */
  redPen: boolean
  actFilter: NininActFilter
  /** 意象：选中（持久）与悬停（瞬时）分离 */
  selectedMotifId: string | null
  hoveredMotifId: string | null
  /** 右栏意象星图（默认收起，保持留白） */
  motifPanelOpen: boolean
  mobilePane: NininMobilePane
  quoteFilter: NininQuoteFilter
  /** 拆信导览：当前站序号；null = 未在导览 */
  tourIndex: number | null

  setView: (view: NininViewId) => void
  /** 拆开某封书简：同时把它的第一首曲目设为全局当前曲目 */
  openLetter: (id: string) => void
  /** 按序号前后翻信 */
  stepLetter: (delta: number) => void
  setRedPen: (on: boolean) => void
  toggleRedPen: () => void
  /** 聚焦曲目：设为全局当前曲目，并把书简游标移到它所属的书简 */
  focusSong: (id: string) => void
  setActFilter: (f: NininActFilter) => void
  selectMotif: (id: string | null) => void
  hoverMotif: (id: string | null) => void
  setMotifPanelOpen: (open: boolean) => void
  setMobilePane: (pane: NininMobilePane) => void
  setQuoteFilter: (f: NininQuoteFilter) => void
  /** 从其他子视图跳回「书简与原稿」并拆开某封书简 */
  showLetter: (id: string) => void
  startTour: () => void
  goTourStop: (index: number) => void
  endTour: () => void
}

export const useNininStore = create<NininState>()((set, get) => ({
  view: 'letters',
  activeLetterId: nininLetters[0].id,
  redPen: false,
  actFilter: 'all',
  selectedMotifId: null,
  hoveredMotifId: null,
  motifPanelOpen: false,
  mobilePane: 'read',
  quoteFilter: 'all',
  tourIndex: null,

  setView: (view) => set({ view }),
  openLetter: (id) => {
    const letter = nininLetterById.get(id)
    if (!letter) return
    const { actFilter } = get()
    set({ activeLetterId: id, actFilter: actFilter === 'all' || actFilter === letter.act ? actFilter : 'all' })
    const archive = useArchiveStore.getState()
    if (!letter.relatedSongIds.includes(archive.activeSongId ?? '')) archive.selectSong(letter.relatedSongIds[0] ?? null)
  },
  stepLetter: (delta) => {
    const i = nininLetters.findIndex((l) => l.id === get().activeLetterId)
    const next = nininLetters[Math.max(0, Math.min(nininLetters.length - 1, i + delta))]
    if (next) get().openLetter(next.id)
  },
  setRedPen: (redPen) => set({ redPen }),
  toggleRedPen: () => set((s) => ({ redPen: !s.redPen })),
  focusSong: (id) => {
    if (!nininSongById.has(id)) return
    const letter = nininLetterBySong(id)
    if (letter) {
      const { actFilter } = get()
      set({ activeLetterId: letter.id, actFilter: actFilter === 'all' || actFilter === letter.act ? actFilter : 'all' })
    }
    if (useArchiveStore.getState().activeSongId !== id) useArchiveStore.getState().selectSong(id)
  },
  setActFilter: (actFilter) => set({ actFilter }),
  selectMotif: (id) => set((s) => ({ selectedMotifId: id && s.selectedMotifId === id ? null : id })),
  hoverMotif: (hoveredMotifId) => set({ hoveredMotifId }),
  setMotifPanelOpen: (motifPanelOpen) => set({ motifPanelOpen }),
  setMobilePane: (mobilePane) => set({ mobilePane }),
  setQuoteFilter: (quoteFilter) => set({ quoteFilter }),
  showLetter: (id) => {
    set({ view: 'letters', mobilePane: 'read' })
    get().openLetter(id)
  },
  startTour: () => get().goTourStop(0),
  goTourStop: (index) => {
    const i = Math.max(0, Math.min(nininTourStops.length - 1, index))
    const stop = nininTourStops[i]
    set({ tourIndex: i })
    // 背后的「书简与原稿」同步拆开本站书简，结束导览后即可接着读
    get().showLetter(stop.letterId)
    get().focusSong(stop.songId)
  },
  endTour: () => set({ tourIndex: null }),
}))

/** 意象聚焦：悬停优先于选中 */
export function useNininMotifFocus() {
  const hovered = useNininStore((s) => s.hoveredMotifId)
  const selected = useNininStore((s) => s.selectedMotifId)
  return hovered ?? selected
}

/** 订阅版：Part 5 当前曲目；全局当前曲目不属于 Part 5 时回退为第一首 */
export function useNininActiveSongId() {
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  return activeSongId && nininSongById.has(activeSongId) ? activeSongId : nininSongs[0].id
}

/** 一键播放：设为当前曲目；已挂载本地音频则直接播放，否则打开播放器 */
export function playNininSong(id: string) {
  useNininStore.getState().focusSong(id)
  const { tracks, loadedSongId, playing, playSong, toggle } = usePlayerStore.getState()
  if (tracks[id]) {
    if (loadedSongId === id) {
      if (!playing) void toggle()
    } else void playSong(id)
  } else useArchiveStore.getState().setPlayerOpen(true)
}

/** 某曲目是否正在播放（本地音频） */
export const useNininPlaying = (id: string) => usePlayerStore((s) => s.playing && s.loadedSongId === id)
