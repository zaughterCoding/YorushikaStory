// Part 3 · 盗作与创作 的展厅状态：子视图、卡带当前面与叙事游标（当前章节）。
// 与 Part 2 的 useArchiveStore 分离；「当前曲目」仍写回 useArchiveStore.activeSongId，让全局播放器跨篇章共用。
import { create } from 'zustand'
import { plagChapters } from '../data'
import type { PlagiarismViewId, TapeSide } from '../types'

export const PLAG_VIEWS: PlagiarismViewId[] = ['tape', 'sources', 'tracks']
export const isPlagView = (v: string | undefined): v is PlagiarismViewId => !!v && (PLAG_VIEWS as string[]).includes(v)

interface PlagiarismState {
  view: PlagiarismViewId
  side: TapeSide
  activeChapterId: string
  setView: (view: PlagiarismViewId) => void
}

export const usePlagiarismStore = create<PlagiarismState>()((set) => ({
  view: 'tape',
  side: 'A',
  activeChapterId: plagChapters[0].id,
  setView: (view) => set({ view }),
}))
