// 播放器状态：与主 Store 分离（timeupdate 高频更新不应触发全局重渲染）。
// 音源统一来自 Cloudflare R2：`${VITE_AUDIO_BASE_URL}/${song.id}.m4a`；<audio> 是模块级单例，跨展厅切换不中断。
import { create } from 'zustand'
import { audioEngine, audioUrl } from '../audio/audioEngine'
import { allSongById, allSongs, songsInArc } from '../data'
import { useArchiveStore } from './useArchiveStore'
import { usePassportStore } from './usePassportStore'

/** 404 / 网络异常 / 解码失败的统一提示 */
export const MSG_NOT_ARCHIVED = '音源暂未归档'
const MSG_NO_BASE = '尚未配置音源地址（VITE_AUDIO_BASE_URL）'
const MSG_BLOCKED = '浏览器拦截了播放，请再点一次播放'

const VOLUME_KEY = 'yorushika-volume'
const PLAY_MODE_KEY = 'yorushika-play-mode'

/** 播放模式：展厅顺序（篇章内续播）/ 单曲循环 / 全馆随机漫游 */
export type PlayMode = 'arc' | 'repeat-one' | 'shuffle-all'
export const PLAY_MODES: PlayMode[] = ['arc', 'repeat-one', 'shuffle-all']
export const PLAY_MODE_LABEL: Record<PlayMode, string> = { arc: '展厅顺序', 'repeat-one': '单曲循环', 'shuffle-all': '全馆随机漫游' }

function readVolume(): { volume: number; muted: boolean } {
  try {
    const v = JSON.parse(localStorage.getItem(VOLUME_KEY) ?? 'null') as { volume?: unknown; muted?: unknown } | null
    const volume = typeof v?.volume === 'number' && v.volume >= 0 && v.volume <= 1 ? v.volume : 0.8
    return { volume, muted: v?.muted === true }
  } catch {
    return { volume: 0.8, muted: false }
  }
}

function readPlayMode(): PlayMode {
  try {
    const v = localStorage.getItem(PLAY_MODE_KEY) ?? ''
    return (PLAY_MODES as string[]).includes(v) ? (v as PlayMode) : 'arc'
  } catch {
    return 'arc'
  }
}

interface PlayerState {
  /** <audio> 当前加载的曲目 */
  loadedSongId: string | null
  playing: boolean
  /** 正在拉取 / 缓冲音频 */
  loading: boolean
  time: number
  duration: number
  /** 当前曲目的错误提示（切歌时清除） */
  error: string | null
  volume: number
  muted: boolean
  /** 播放模式（持久化到 localStorage） */
  playMode: PlayMode

  /** 仅预载元数据、不播放（叙事焦点切换时用） */
  preload: (songId: string) => void
  /** 加载并播放某曲目 */
  playSong: (songId: string) => Promise<void>
  /** 加载并播放某曲目；sec > 0 时在元数据就绪后（同一首已就绪则立即）跳到该秒 */
  playSongAt: (songId: string, sec?: number | null) => Promise<void>
  /** 播放 / 暂停当前已加载的曲目 */
  toggle: () => Promise<void>
  seek: (sec: number) => void
  setVolume: (volume: number) => void
  toggleMute: () => void
  /**
   * 上一首 / 下一首，并同步叙事焦点：
   * 展厅顺序 / 单曲循环 → 在参照曲目所属篇章内按曲序循环；
   * 全馆随机漫游 → 「下一首」从全部曲目随机抽取（不与当前重复），「上一首」沿漫游足迹回退。
   */
  step: (delta: 1 | -1, fromSongId?: string | null) => void
  /** 展厅顺序 → 单曲循环 → 全馆随机漫游 → 展厅顺序 */
  cyclePlayMode: () => void
}

/** 等待元数据就绪后再执行的跳转（playSongAt）；在元数据就绪前切到别的曲目即作废 */
let pendingSeek: { songId: string; sec: number } | null = null
const dropPendingSeek = (songId: string) => {
  if (pendingSeek && pendingSeek.songId !== songId) pendingSeek = null
}

/** 全馆随机漫游的足迹：「上一首」沿足迹回退 */
const shuffleTrail: string[] = []
const SHUFFLE_TRAIL_MAX = 50

/** 从全部曲目中随机抽一首，避免与当前曲目重复 */
function randomSongId(exclude: string | null | undefined): string | null {
  const pool = exclude ? allSongs.filter((s) => s.id !== exclude) : allSongs
  if (!pool.length) return exclude ?? null
  return pool[Math.floor(Math.random() * pool.length)].id
}

export const usePlayerStore = create<PlayerState>()((set, get) => ({
  loadedSongId: null,
  playing: false,
  loading: false,
  time: 0,
  duration: 0,
  error: null,
  ...readVolume(),
  playMode: readPlayMode(),

  preload: (songId) => {
    if (get().loadedSongId === songId) return
    dropPendingSeek(songId)
    const url = audioUrl(songId)
    if (!url) return
    audioEngine.load(url)
    set({ loadedSongId: songId, error: null, loading: false, time: 0, duration: 0 })
  },

  playSong: async (songId) => {
    dropPendingSeek(songId)
    const url = audioUrl(songId)
    const changed = get().loadedSongId !== songId
    if (!url) {
      audioEngine.pause()
      set({ loadedSongId: songId, playing: false, loading: false, error: MSG_NO_BASE, ...(changed ? { time: 0, duration: 0 } : {}) })
      return
    }
    audioEngine.load(url)
    set({ loadedSongId: songId, error: null, loading: true, ...(changed ? { time: 0, duration: 0 } : {}) })
    try {
      await audioEngine.play()
    } catch (e) {
      // 期间已切到别的曲目，或被下一次 load 打断：交给新请求处理
      if (get().loadedSongId !== songId || (e as DOMException).name === 'AbortError') return
      set({
        playing: false,
        loading: false,
        error: (e as DOMException).name === 'NotAllowedError' ? MSG_BLOCKED : MSG_NOT_ARCHIVED,
      })
    }
  },

  playSongAt: async (songId, sec) => {
    pendingSeek = null
    const target = sec != null && Number.isFinite(sec) && sec > 0 ? sec : null
    if (target != null) {
      // 同一首且元数据已就绪：立即跳转；否则等 loadedmetadata 再跳
      if (get().loadedSongId === songId && get().duration > 0 && audioEngine.audio.readyState >= 1) get().seek(target)
      else pendingSeek = { songId, sec: target }
    }
    await get().playSong(songId)
  },

  toggle: async () => {
    const { playing, loadedSongId } = get()
    if (!loadedSongId) return
    if (playing) audioEngine.pause()
    else await get().playSong(loadedSongId)
  },

  seek: (sec) => {
    audioEngine.seek(sec)
    set({ time: sec })
  },

  setVolume: (volume) => {
    const v = Math.min(1, Math.max(0, volume))
    set({ volume: v, muted: v === 0 })
  },

  toggleMute: () => {
    const { muted, volume } = get()
    // 音量拖到 0 后取消静音：恢复到一个可听见的音量
    set(muted && volume === 0 ? { muted: false, volume: 0.5 } : { muted: !muted })
  },

  step: (delta, fromSongId) => {
    const { loadedSongId, time, playSong, seek, playMode } = get()
    const from = fromSongId ?? loadedSongId
    const song = from ? allSongById.get(from) : undefined
    // 上一首：已播过 3 秒则回到本曲开头
    if (delta === -1 && song && from === loadedSongId && time > 3) return seek(0)

    let target: string | null = null
    if (playMode === 'shuffle-all') {
      if (delta === 1) {
        target = randomSongId(from)
        if (from && target && target !== from) {
          shuffleTrail.push(from)
          if (shuffleTrail.length > SHUFFLE_TRAIL_MAX) shuffleTrail.shift()
        }
      } else {
        // 沿漫游足迹回退；足迹为空时退回篇章内的上一首
        while (shuffleTrail.length && !target) {
          const prev = shuffleTrail.pop()!
          if (prev !== from && allSongById.has(prev)) target = prev
        }
      }
    }
    if (!target) {
      if (!song) return
      const list = songsInArc(song.arc)
      const i = list.findIndex((s) => s.id === song.id)
      target = list[(i + delta + list.length) % list.length].id
    }
    void playSong(target)
    useArchiveStore.setState({ activeSongId: target })
  },

  cyclePlayMode: () => {
    const next = PLAY_MODES[(PLAY_MODES.indexOf(get().playMode) + 1) % PLAY_MODES.length]
    shuffleTrail.length = 0
    set({ playMode: next })
    try {
      localStorage.setItem(PLAY_MODE_KEY, next)
    } catch {
      /* 隐私模式等场景写入失败无妨 */
    }
  },
}))

/** 一键播放：同一首则播放 / 暂停切换，否则切歌播放 */
export function togglePlaySong(songId: string) {
  const { loadedSongId, toggle, playSong } = usePlayerStore.getState()
  if (loadedSongId === songId) void toggle()
  else void playSong(songId)
}

/** 确保某曲目在播放：已在播放则不打断，暂停中则继续，否则切歌 */
export function ensurePlaying(songId: string) {
  const { loadedSongId, playing, playSong } = usePlayerStore.getState()
  if (loadedSongId === songId && playing) return
  void playSong(songId)
}

// —— 音量：Store → <audio>，并持久化 ——
const applyVolume = ({ volume, muted }: { volume: number; muted: boolean }) => {
  audioEngine.setVolume(volume, muted)
  try {
    localStorage.setItem(VOLUME_KEY, JSON.stringify({ volume, muted }))
  } catch {
    /* 隐私模式等场景写入失败无妨 */
  }
}
applyVolume(usePlayerStore.getState())
usePlayerStore.subscribe((s, prev) => {
  if (s.volume !== prev.volume || s.muted !== prev.muted) applyVolume(s)
})

// —— <audio> 事件 → Store ——
const a = audioEngine.audio
a.addEventListener('play', () => usePlayerStore.setState({ playing: true }))
a.addEventListener('playing', () => {
  usePlayerStore.setState({ playing: true, loading: false })
  // 观展集章：曲目真正响起才记为「已聆听」（被拦截 / 未归档的不算）
  usePassportStore.getState().recordSongListen(usePlayerStore.getState().loadedSongId)
})
a.addEventListener('pause', () => usePlayerStore.setState({ playing: false, loading: false }))
a.addEventListener('waiting', () => usePlayerStore.setState({ loading: true }))
a.addEventListener('timeupdate', () => usePlayerStore.setState({ time: a.currentTime }))
a.addEventListener('loadedmetadata', () => {
  usePlayerStore.setState({ duration: a.duration })
  // playSongAt 的延迟跳转：只对仍是当前曲目的请求生效
  const p = pendingSeek
  pendingSeek = null
  if (p && p.songId === usePlayerStore.getState().loadedSongId && Number.isFinite(a.duration) && a.duration > 0) {
    usePlayerStore.getState().seek(Math.min(p.sec, Math.max(0, a.duration - 1)))
  }
})
a.addEventListener('durationchange', () => usePlayerStore.setState({ duration: a.duration }))
// 404（尚未上传）/ 网络异常 / 跨域被拒：重置播放态并给出温和提示
a.addEventListener('error', () => {
  pendingSeek = null
  if (a.getAttribute('src')) usePlayerStore.setState({ error: MSG_NOT_ARCHIVED, playing: false, loading: false, time: 0, duration: 0 })
})
// 播完：单曲循环 → 回到开头重播；全馆随机漫游 → 随机抽下一首；
// 展厅顺序 → 续播本篇章的下一首，篇章最后一首播完即停
a.addEventListener('ended', () => {
  const { loadedSongId, step, playMode, seek, playSong } = usePlayerStore.getState()
  const song = loadedSongId ? allSongById.get(loadedSongId) : undefined
  if (!song) return
  if (playMode === 'repeat-one') {
    seek(0)
    void playSong(song.id)
    return
  }
  if (playMode === 'shuffle-all') return step(1, song.id)
  const list = songsInArc(song.arc)
  if (list[list.length - 1]?.id !== song.id) step(1)
})

export const formatTime = (s: number) =>
  Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00'

/** 两位分钟的时间戳：互文卡片的「▶ 02:14」 */
export const formatStamp = (s: number) =>
  Number.isFinite(s) ? `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '00:00'

export const songTitle = (id: string | null) => (id ? (allSongById.get(id)?.titleJa ?? '') : '')
