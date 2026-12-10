// Part 3 · 盗作与创作 的展厅状态：子视图、卡带当前面、叙事游标（当前章节）与意象聚焦。
// 与 Part 2 的 useArchiveStore 分离；「当前曲目」写回 useArchiveStore.activeSongId，让全局播放器跨篇章共用。
import { create } from 'zustand'
import { plagChapterById, plagChapters, plagSongById, plagSongsBySide } from '../data'
import { plagTourStops } from '../data/arcs/plagiarism/tourStops'
import type { PlagiarismViewId, TapeSide } from '../types'
import { useArchiveStore } from './useArchiveStore'
import { usePlayerStore } from './usePlayerStore'

export const PLAG_VIEWS: PlagiarismViewId[] = ['tape', 'sources', 'tracks']
export const isPlagView = (v: string | undefined): v is PlagiarismViewId => !!v && (PLAG_VIEWS as string[]).includes(v)

const COLLAPSE_KEY = 'yorushika-plag-motif-open'
const readMotifOpen = () => {
  try {
    return localStorage.getItem(COLLAPSE_KEY) !== '0'
  } catch {
    return true
  }
}

/** 手机「磁带与档案」下方的分段：小说档案 / 时代目录 */
export type PlagMobilePane = 'novel' | 'era'

interface PlagiarismState {
  view: PlagiarismViewId
  side: TapeSide
  activeChapterId: string
  /** 意象：选中（持久）与悬停（瞬时）分离 */
  selectedMotifId: string | null
  hoveredMotifId: string | null
  motifOpen: boolean
  mobilePane: PlagMobilePane
  /** 卡带自白导览：当前站序号；null = 未在导览 */
  tourIndex: number | null

  setView: (view: PlagiarismViewId) => void
  /** 翻面：切到另一面的第一章与第一首 */
  flipSide: (side?: TapeSide) => void
  selectChapter: (id: string) => void
  stepChapter: (delta: number) => void
  /** 聚焦曲目：卡带翻到该面，章节切到该曲所属章节（当前章节已包含时不动） */
  focusSong: (id: string) => void
  selectMotif: (id: string | null) => void
  hoverMotif: (id: string | null) => void
  setMotifOpen: (open: boolean) => void
  setMobilePane: (pane: PlagMobilePane) => void
  startTour: () => void
  goTourStop: (index: number) => void
  endTour: () => void
}

const setActiveSong = (id: string | null | undefined) => {
  if (id && useArchiveStore.getState().activeSongId !== id) useArchiveStore.getState().selectSong(id)
}

export const usePlagiarismStore = create<PlagiarismState>()((set, get) => ({
  view: 'tape',
  side: 'A',
  activeChapterId: plagChapters[0].id,
  selectedMotifId: null,
  hoveredMotifId: null,
  motifOpen: readMotifOpen(),
  mobilePane: 'novel',
  tourIndex: null,

  setView: (view) => set({ view }),

  flipSide: (to) => {
    const side = to ?? (get().side === 'A' ? 'B' : 'A')
    if (side === get().side) return
    const chapter = plagChapters.find((c) => c.side === side)!
    set({ side, activeChapterId: chapter.id })
    setActiveSong(chapter.relatedSongIds[0] ?? plagSongsBySide(side)[0]?.id)
  },

  selectChapter: (id) => {
    const chapter = plagChapterById.get(id)
    if (!chapter) return
    set({ activeChapterId: id, side: chapter.side })
    // 当前曲目已属于该章则保持，否则切到该章第一首
    const cur = currentPlagSongId()
    setActiveSong(cur && chapter.relatedSongIds.includes(cur) ? cur : chapter.relatedSongIds[0])
  },

  stepChapter: (delta) => {
    const i = plagChapters.findIndex((c) => c.id === get().activeChapterId)
    const next = plagChapters[Math.max(0, Math.min(plagChapters.length - 1, i + delta))]
    if (next) get().selectChapter(next.id)
  },

  focusSong: (id) => {
    const song = plagSongById.get(id)
    if (!song) return
    const cur = plagChapterById.get(get().activeChapterId)
    const keep = cur?.relatedSongIds.includes(id)
    set({ side: song.side, activeChapterId: keep ? cur!.id : (song.chapterIds[0] ?? get().activeChapterId) })
    setActiveSong(id)
  },

  selectMotif: (id) => set((s) => ({ selectedMotifId: id && s.selectedMotifId === id ? null : id })),
  hoverMotif: (hoveredMotifId) => set({ hoveredMotifId }),
  setMotifOpen: (motifOpen) => {
    set({ motifOpen })
    try {
      localStorage.setItem(COLLAPSE_KEY, motifOpen ? '1' : '0')
    } catch {
      /* ignore */
    }
  },
  setMobilePane: (mobilePane) => set({ mobilePane }),

  startTour: () => get().goTourStop(0),
  goTourStop: (index) => {
    const stop = plagTourStops[Math.max(0, Math.min(plagTourStops.length - 1, index))]
    // 导览站显式指定章节与曲目（曲目可来自相邻章节，如第 3 站的《思想犯》），不走 focusSong 的章节推导
    set({
      tourIndex: plagTourStops.indexOf(stop),
      view: 'tape',
      side: stop.side,
      activeChapterId: stop.chapterId,
      selectedMotifId: null,
      hoveredMotifId: null,
      mobilePane: 'novel',
    })
    setActiveSong(stop.songId)
  },
  endTour: () => set({ tourIndex: null }),
}))

/** 全局「当前曲目」若是 Part 3 曲目则返回它 */
export function currentPlagSongId(): string | null {
  const id = useArchiveStore.getState().activeSongId
  return id && plagSongById.has(id) ? id : null
}

/** 订阅版：Part 3 当前曲目；全局当前曲目不属于 Part 3 时回退为当前章节的第一首 */
export function usePlagActiveSongId() {
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  const chapterId = usePlagiarismStore((s) => s.activeChapterId)
  if (activeSongId && plagSongById.has(activeSongId)) return activeSongId
  return plagChapterById.get(chapterId)?.relatedSongIds[0] ?? null
}

/** 一键播放：设为当前曲目；已挂载本地音频则直接播放，否则打开播放器（B 站 / 本地导入） */
export function playPlagSong(id: string) {
  usePlagiarismStore.getState().focusSong(id)
  const { tracks, loadedSongId, playing, playSong, toggle } = usePlayerStore.getState()
  if (tracks[id]) {
    if (loadedSongId === id) {
      if (!playing) void toggle()
    } else void playSong(id)
  } else useArchiveStore.getState().setPlayerOpen(true)
}

/** 正在播放的是否为 Part 3 曲目（卡带卷轴据此旋转） */
export const usePlagTapeRolling = () =>
  usePlayerStore((s) => s.playing && !!s.loadedSongId && plagSongById.has(s.loadedSongId))
