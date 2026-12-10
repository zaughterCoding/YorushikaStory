// 播放器状态：与主 Store 分离（timeupdate 高频更新不应触发全局重渲染）。
import { create } from 'zustand'
import { localAudio, matchSongByFileName } from '../audio/localAudio'
import { allSongById, allSongs } from '../data'

export interface MountedTrack {
  url: string
  fileName: string
}

interface PlayerState {
  /** songId → 本地文件 */
  tracks: Record<string, MountedTrack>
  /** <audio> 当前加载的曲目 */
  loadedSongId: string | null
  playing: boolean
  time: number
  duration: number
  error: string | null

  mountFiles: (files: File[], fallbackSongId: string | null) => { matched: string[]; fallback: string | null; skipped: string[] }
  unmount: (songId: string) => void
  /** 加载并播放某曲目的本地文件 */
  playSong: (songId: string) => Promise<void>
  toggle: () => Promise<void>
  seek: (sec: number) => void
}

export const usePlayerStore = create<PlayerState>()((set, get) => ({
  tracks: {},
  loadedSongId: null,
  playing: false,
  time: 0,
  duration: 0,
  error: null,

  mountFiles: (files, fallbackSongId) => {
    const tracks = { ...get().tracks }
    const matched: string[] = []
    const skipped: string[] = []
    let fallback: string | null = null
    for (const file of files) {
      const song = matchSongByFileName(file.name, allSongs)
      // 只有一个无法识别的文件时挂到当前曲目，其余未识别文件跳过
      const target = song?.id ?? (files.length === 1 && fallbackSongId ? fallbackSongId : null)
      if (!target) {
        skipped.push(file.name)
        continue
      }
      if (tracks[target]) URL.revokeObjectURL(tracks[target].url)
      tracks[target] = { url: URL.createObjectURL(file), fileName: file.name }
      if (song) matched.push(target)
      else fallback = target
    }
    set({ tracks, error: null })
    return { matched, fallback, skipped }
  },

  unmount: (songId) => {
    const tracks = { ...get().tracks }
    const t = tracks[songId]
    if (!t) return
    if (get().loadedSongId === songId) {
      localAudio.stop()
      set({ loadedSongId: null, playing: false, time: 0, duration: 0 })
    }
    URL.revokeObjectURL(t.url)
    delete tracks[songId]
    set({ tracks })
  },

  playSong: async (songId) => {
    const t = get().tracks[songId]
    if (!t) return
    localAudio.load(t.url)
    set({ loadedSongId: songId, error: null })
    try {
      await localAudio.play()
    } catch (e) {
      set({ error: `无法播放：${(e as Error).message}` })
    }
  },

  toggle: async () => {
    const { playing, loadedSongId } = get()
    if (!loadedSongId) return
    if (playing) localAudio.pause()
    else await get().playSong(loadedSongId)
  },

  seek: (sec) => localAudio.seek(sec),
}))

// —— <audio> 事件 → Store ——
const a = localAudio.audio
a.addEventListener('play', () => usePlayerStore.setState({ playing: true }))
a.addEventListener('pause', () => usePlayerStore.setState({ playing: false }))
a.addEventListener('timeupdate', () => usePlayerStore.setState({ time: a.currentTime }))
a.addEventListener('loadedmetadata', () => usePlayerStore.setState({ duration: a.duration, time: 0 }))
a.addEventListener('error', () => {
  if (a.getAttribute('src')) usePlayerStore.setState({ error: '音频解码失败，请换一个文件格式试试', playing: false })
})
// 播完自动续播下一首已挂载的曲目（按篇章 → 专辑曲序，跨篇章连续）
a.addEventListener('ended', () => {
  const { tracks, loadedSongId, playSong } = usePlayerStore.getState()
  const order = allSongs.map((s) => s.id)
  const start = loadedSongId ? order.indexOf(loadedSongId) : -1
  const next = order.slice(start + 1).find((id) => tracks[id])
  if (next) void playSong(next)
})

export const formatTime = (s: number) =>
  Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00'

export const songTitle = (id: string | null) => (id ? (allSongById.get(id)?.titleJa ?? '') : '')
