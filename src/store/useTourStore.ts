// 故事导览状态（Part 2 专属）：序章弹窗、导览开关与当前站次。
// v2.0：序章不再在打开网站时弹出，而是在首次进入 Part 2 展厅时触发（见 autoWelcome），不挡住 Home 大厅。
// 切站时把这一站的书信 / 地点 / 曲目写进 useArchiveStore，地图 flyTo、氛围背景、播放器都随之联动。
import { create } from 'zustand'
import { tourStops, type TourStop } from '../data/tourStops'
import { useArchiveStore } from './useArchiveStore'
import { usePlayerStore } from './usePlayerStore'

const WELCOME_KEY = 'yorushika-welcome-seen'

const readSeen = () => {
  try {
    return localStorage.getItem(WELCOME_KEY) === '1'
  } catch {
    return false
  }
}
const markSeen = () => {
  try {
    localStorage.setItem(WELCOME_KEY, '1')
  } catch {
    /* ignore */
  }
}

/** 把一站的叙事焦点写入主 store：先按书信对齐时间轴，再覆盖为这一站指定的地点与曲目 */
function applyStop(stop: TourStop) {
  const archive = useArchiveStore.getState()
  archive.selectLetter(stop.letterId)
  useArchiveStore.setState((s) => ({
    perspective: 'both',
    activeLocationId: stop.locationId,
    activeSongId: stop.songId,
    selectedMotifId: null,
    hoveredMotifId: null,
    focusNonce: s.focusNonce + 1,
  }))
}

interface TourState {
  welcomeOpen: boolean
  active: boolean
  index: number
  openWelcome: () => void
  /** 首次进入 Part 2 时自动弹出序章（看过一次后不再自动弹出） */
  autoWelcome: () => void
  /** 离开 Part 2（回大厅）：收起序章与导览 */
  leave: () => void
  /** 关闭序章（跳过，直接自由探索） */
  dismissWelcome: () => void
  start: (index?: number) => void
  go: (index: number) => void
  next: () => void
  prev: () => void
  /** 退出导览；finished=true 时进入完整考据馆（书信视图） */
  exit: (finished?: boolean) => void
}

export const useTourStore = create<TourState>()((set, get) => ({
  welcomeOpen: false,
  active: false,
  index: 0,

  openWelcome: () => set({ welcomeOpen: true }),
  autoWelcome: () => {
    if (!readSeen() && !get().active) set({ welcomeOpen: true })
  },
  leave: () => set({ welcomeOpen: false, active: false }),
  dismissWelcome: () => {
    markSeen()
    set({ welcomeOpen: false })
  },

  start: (index = 0) => {
    markSeen()
    set({ welcomeOpen: false, active: true, index })
    applyStop(tourStops[index])
  },

  go: (index) => {
    const i = Math.max(0, Math.min(tourStops.length - 1, index))
    if (i === get().index) return
    set({ index: i })
    applyStop(tourStops[i])
  },
  next: () => get().go(get().index + 1),
  prev: () => get().go(get().index - 1),

  exit: (finished = false) => {
    set({ active: false })
    if (finished) useArchiveStore.getState().setView('letters')
  },
}))

/** 「播放这一幕的曲目」：已挂载本地音频则直接播放，否则打开播放器浮窗（B 站） */
export function playStopSong(stop: TourStop) {
  const player = usePlayerStore.getState()
  const archive = useArchiveStore.getState()
  if (archive.activeSongId !== stop.songId) useArchiveStore.setState({ activeSongId: stop.songId })
  if (player.tracks[stop.songId]) {
    void player.playSong(stop.songId)
    return
  }
  archive.setPlayerMode('bilibili')
  archive.setPlayerOpen(true)
}
