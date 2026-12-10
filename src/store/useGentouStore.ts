// Part 4 · 幻燈画廊 的展厅状态：子视图、展墙筛选与意象聚焦。
// 与 Part 2/3 的 store 分离；「当前曲目」写回 useArchiveStore.activeSongId，让全局播放器跨篇章共用。
import { create } from 'zustand'
import { useMemo } from 'react'
import { gentouSongById, gentouSongs } from '../data'
import { gentouTourStops } from '../data/arcs/gentou/tourStops'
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
  /** 画廊漫游右侧的意象星图抽屉 */
  motifDrawerOpen: boolean
  /** 策展人导览：当前站序号；null = 未在导览 */
  tourIndex: number | null

  setView: (view: GentouViewId) => void
  setChapterFilter: (f: GentouChapterFilter) => void
  setDigitalOnly: (on: boolean) => void
  /** 聚焦展品：设为全局当前曲目 */
  focusSong: (id: string) => void
  selectMotif: (id: string | null) => void
  hoverMotif: (id: string | null) => void
  setMotifDrawerOpen: (open: boolean) => void
  /** 从书架 / 图鉴跳回画廊并聚焦某幅画（清除会把它筛掉的条件） */
  showInGallery: (id: string) => void
  startTour: () => void
  goTourStop: (index: number) => void
  endTour: () => void
}

export const useGentouStore = create<GentouState>()((set, get) => ({
  view: 'gallery',
  chapterFilter: 'all',
  digitalOnly: false,
  selectedMotifId: null,
  hoveredMotifId: null,
  motifDrawerOpen: false,
  tourIndex: null,

  setView: (view) => set({ view }),
  setChapterFilter: (chapterFilter) => set({ chapterFilter }),
  setDigitalOnly: (digitalOnly) => set({ digitalOnly }),
  focusSong: (id) => {
    if (!gentouSongById.has(id)) return
    if (useArchiveStore.getState().activeSongId !== id) useArchiveStore.getState().selectSong(id)
  },
  selectMotif: (id) => set((s) => ({ selectedMotifId: id && s.selectedMotifId === id ? null : id })),
  hoverMotif: (hoveredMotifId) => set({ hoveredMotifId }),
  setMotifDrawerOpen: (motifDrawerOpen) => set({ motifDrawerOpen }),
  showInGallery: (id) => {
    const song = gentouSongById.get(id)
    if (!song) return
    const { chapterFilter, digitalOnly } = get()
    set({
      view: 'gallery',
      chapterFilter: chapterFilter === 'all' || chapterFilter === song.chapter ? chapterFilter : 'all',
      digitalOnly: digitalOnly && song.releaseType !== 'digital' ? false : digitalOnly,
      selectedMotifId: null,
    })
    get().focusSong(id)
  },
  startTour: () => get().goTourStop(0),
  goTourStop: (index) => {
    const i = Math.max(0, Math.min(gentouTourStops.length - 1, index))
    set({ tourIndex: i, hoveredMotifId: null })
    get().showInGallery(gentouTourStops[i].songId)
  },
  endTour: () => set({ tourIndex: null }),
}))

/** 展墙上按章节 / 版本筛选后的展品 */
export function useGallerySongs() {
  const chapterFilter = useGentouStore((s) => s.chapterFilter)
  const digitalOnly = useGentouStore((s) => s.digitalOnly)
  return useMemo(
    () => gentouSongs.filter((s) => (chapterFilter === 'all' || s.chapter === chapterFilter) && (!digitalOnly || s.releaseType === 'digital')),
    [chapterFilter, digitalOnly],
  )
}

/** 意象聚焦：悬停优先于选中 */
export function useGentouMotifFocus() {
  const hovered = useGentouStore((s) => s.hoveredMotifId)
  const selected = useGentouStore((s) => s.selectedMotifId)
  return hovered ?? selected
}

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
