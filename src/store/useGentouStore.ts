// Part 4 · 幻燈画廊 的展厅状态：子视图、展墙筛选与意象聚焦。
// 与 Part 2/3 的 store 分离；「当前曲目」写回 useArchiveStore.activeSongId，让全局播放器跨篇章共用。
import { create } from 'zustand'
import { gentouSongById, gentouSongs } from '../data'
import type { GentouChapter, GentouViewId } from '../types'
import { useArchiveStore } from './useArchiveStore'
import { usePlayerStore } from './usePlayerStore'

export const GENTOU_VIEWS: GentouViewId[] = ['gallery', 'library', 'catalogue']
export const isGentouView = (v: string | undefined): v is GentouViewId => !!v && (GENTOU_VIEWS as string[]).includes(v)

/** 展墙章节筛选：全部 / 第 1 章 / 第 2 章 */
export type GentouChapterFilter = 'all' | GentouChapter

interface GentouState {
  view: GentouViewId
  chapterFilter: GentouChapterFilter
  /** 仅看另有数字发行的曲目 */
  digitalOnly: boolean
  /** 意象：选中（持久）与悬停（瞬时）分离 */
  selectedMotifId: string | null
  hoveredMotifId: string | null

  setView: (view: GentouViewId) => void
  setChapterFilter: (f: GentouChapterFilter) => void
  setDigitalOnly: (on: boolean) => void
  /** 聚焦展品：设为全局当前曲目 */
  focusSong: (id: string) => void
  selectMotif: (id: string | null) => void
  hoverMotif: (id: string | null) => void
}

export const useGentouStore = create<GentouState>()((set) => ({
  view: 'gallery',
  chapterFilter: 'all',
  digitalOnly: false,
  selectedMotifId: null,
  hoveredMotifId: null,

  setView: (view) => set({ view }),
  setChapterFilter: (chapterFilter) => set({ chapterFilter }),
  setDigitalOnly: (digitalOnly) => set({ digitalOnly }),
  focusSong: (id) => {
    if (!gentouSongById.has(id)) return
    if (useArchiveStore.getState().activeSongId !== id) useArchiveStore.getState().selectSong(id)
  },
  selectMotif: (id) => set((s) => ({ selectedMotifId: id && s.selectedMotifId === id ? null : id })),
  hoverMotif: (hoveredMotifId) => set({ hoveredMotifId }),
}))

/** 订阅版：Part 4 当前展品；全局当前曲目不属于 Part 4 时回退为第一幅 */
export function useGentouActiveSongId() {
  const activeSongId = useArchiveStore((s) => s.activeSongId)
  return activeSongId && gentouSongById.has(activeSongId) ? activeSongId : gentouSongs[0].id
}

/** 一键播放：设为当前展品；已挂载本地音频则直接播放，否则打开播放器 */
export function playGentouSong(id: string) {
  useGentouStore.getState().focusSong(id)
  const { tracks, loadedSongId, playing, playSong, toggle } = usePlayerStore.getState()
  if (tracks[id]) {
    if (loadedSongId === id) {
      if (!playing) void toggle()
    } else void playSong(id)
  } else useArchiveStore.getState().setPlayerOpen(true)
}

/** 某曲目是否正在投映（本地音频播放中） */
export const useGentouPlaying = (id: string) => usePlayerStore((s) => s.playing && s.loadedSongId === id)
