// Part 5 · 二人称 的展厅状态：子视图、当前书简与先生の红笔批注开关。
// 与 Part 2~4 的 store 分离；「当前曲目」写回 useArchiveStore.activeSongId，让全局播放器跨篇章共用。
import { create } from 'zustand'
import { nininLetterById, nininLetterBySong, nininLetters, nininSongById, nininSongs } from '../data'
import type { NininViewId } from '../types'
import { useArchiveStore } from './useArchiveStore'
import { usePlayerStore } from './usePlayerStore'

export const NININ_VIEWS: NininViewId[] = ['letters', 'quotes', 'tracks']
export const isNininView = (v: string | undefined): v is NininViewId => !!v && (NININ_VIEWS as string[]).includes(v)

interface NininState {
  view: NininViewId
  /** 当前拆开的书简 */
  activeLetterId: string
  /** 先生の红笔批注（添削）：在本展厅内保持 */
  redPen: boolean

  setView: (view: NininViewId) => void
  /** 拆开某封书简：同时把它的第一首曲目设为全局当前曲目 */
  openLetter: (id: string) => void
  /** 按序号前后翻信 */
  stepLetter: (delta: number) => void
  setRedPen: (on: boolean) => void
  toggleRedPen: () => void
  /** 聚焦曲目：设为全局当前曲目，并把书简游标移到它所属的书简 */
  focusSong: (id: string) => void
}

export const useNininStore = create<NininState>()((set, get) => ({
  view: 'letters',
  activeLetterId: nininLetters[0].id,
  redPen: false,

  setView: (view) => set({ view }),
  openLetter: (id) => {
    const letter = nininLetterById.get(id)
    if (!letter) return
    set({ activeLetterId: id })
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
    if (letter) set({ activeLetterId: letter.id })
    if (useArchiveStore.getState().activeSongId !== id) useArchiveStore.getState().selectSong(id)
  },
}))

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
