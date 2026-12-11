// 顶层路由：Home 档案总大厅 ↔ 各篇章展厅。篇章内的子视图由各篇章自己的 store 管理：
//   Part 2 → useArchiveStore.view；Part 3 → usePlagiarismStore.view。
//
// Hash 路由表（GitHub Pages 无需服务端路由）：
//   #/                          Home 总大厅
//   #/arc/amy-elma/<view>       Part 2 · 时空书信（view = letters | intertext | pilgrimage | archive）
//   #/arc/amy-elma              同上，沿用当前视图
//   #/arc/plagiarism/<view>     Part 3 · 盗作与创作（view = tape | sources | tracks）
//   #/arc/gentou/<view>         Part 4 · 幻燈画廊（view = gallery | library | catalogue）
//   #/arc/nininshou/<view>      Part 5 · 二人称（view = letters | quotes | tracks）
//   #/arc/natsukusa/<view>      Part 1 · 夏草与败犬（view = projector | origins | rolls）
//   #/arc/extras/<view>         Part 6 · 拾遗馆（view = listening | origins | chronology）
//   #/letters 等 v1.0 旧链接     自动重定向到 #/arc/amy-elma/<view>
//   #/arc/<未开放篇章>           回到大厅并打开该篇章的预告浮层
//   其他任意 hash               回到大厅（绝不 404）
import { create } from 'zustand'
import { arcById, DEFAULT_ARC_ID } from '../config/arcs'
import type { ExtrasViewId, GentouViewId, NatsuViewId, NininViewId, PlagiarismViewId, ViewId } from '../types'
import { isExtrasView } from './useExtrasStore'
import { isGentouView } from './useGentouStore'
import { isNatsuView } from './useNatsuStore'
import { isNininView } from './useNininStore'
import { isPlagView } from './usePlagiarismStore'

export type Route = { name: 'home' } | { name: 'arc'; arcId: string }

const VIEWS: ViewId[] = ['letters', 'intertext', 'pilgrimage', 'archive']
const isView = (v: string | undefined): v is ViewId => !!v && (VIEWS as string[]).includes(v)

export interface ParsedHash {
  route: Route
  /** Part 2 篇章内视图；undefined 表示沿用当前视图 */
  view?: ViewId
  /** Part 3 篇章内视图；undefined 表示沿用当前视图 */
  plagView?: PlagiarismViewId
  /** Part 4 篇章内视图；undefined 表示沿用当前视图 */
  gentouView?: GentouViewId
  /** Part 5 篇章内视图；undefined 表示沿用当前视图 */
  nininView?: NininViewId
  /** Part 1 篇章内视图；undefined 表示沿用当前视图 */
  natsuView?: NatsuViewId
  /** Part 6 篇章内视图；undefined 表示沿用当前视图 */
  extrasView?: ExtrasViewId
  /** 未开放篇章：在大厅上打开预告浮层 */
  previewArcId?: string
}

export function parseHash(hash: string): ParsedHash {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  if (!parts.length) return { route: { name: 'home' } }
  // v1.0 旧链接：#/letters、#/pilgrimage ……
  if (parts.length === 1 && isView(parts[0])) return { route: { name: 'arc', arcId: DEFAULT_ARC_ID }, view: parts[0] }
  if (parts[0] === 'arc' && parts[1]) {
    const arc = arcById.get(parts[1])
    if (arc?.status === 'available') {
      const route: Route = { name: 'arc', arcId: arc.id }
      if (arc.id === 'plagiarism') return { route, plagView: isPlagView(parts[2]) ? parts[2] : undefined }
      if (arc.id === 'gentou') return { route, gentouView: isGentouView(parts[2]) ? parts[2] : undefined }
      if (arc.id === 'nininshou') return { route, nininView: isNininView(parts[2]) ? parts[2] : undefined }
      if (arc.id === 'natsukusa') return { route, natsuView: isNatsuView(parts[2]) ? parts[2] : undefined }
      if (arc.id === 'extras') return { route, extrasView: isExtrasView(parts[2]) ? parts[2] : undefined }
      return { route, view: isView(parts[2]) ? parts[2] : undefined }
    }
    if (arc) return { route: { name: 'home' }, previewArcId: arc.id }
  }
  return { route: { name: 'home' } }
}

/** 规范化 hash：大厅为 #/，篇章为 #/arc/<id>/<该篇章的当前子视图> */
export const canonicalHash = (
  route: Route,
  views: { view: ViewId; plagView: PlagiarismViewId; gentouView: GentouViewId; nininView: NininViewId; natsuView: NatsuViewId; extrasView: ExtrasViewId },
) => {
  if (route.name === 'home') return '#/'
  const sub =
    route.arcId === 'plagiarism'
      ? views.plagView
      : route.arcId === 'gentou'
        ? views.gentouView
        : route.arcId === 'nininshou'
          ? views.nininView
          : route.arcId === 'natsukusa'
            ? views.natsuView
            : route.arcId === 'extras'
              ? views.extrasView
              : views.view
  return `#/arc/${route.arcId}/${sub}`
}

interface RouteState {
  route: Route
  /** 预告浮层中展示的篇章（未开放篇章） */
  previewArcId: string | null
  /** 大厅中悬停 / 聚焦的展厅：氛围背景随之变色 */
  ambientArcId: string | null
  setAmbientArc: (arcId: string | null) => void
  goHome: () => void
  /** 进入篇章；未开放的篇章改为在大厅打开预告浮层 */
  enterArc: (arcId: string) => void
  openPreview: (arcId: string) => void
  closePreview: () => void
}

export const useRouteStore = create<RouteState>()((set) => ({
  route: { name: 'home' },
  previewArcId: null,
  ambientArcId: null,
  setAmbientArc: (ambientArcId) => set({ ambientArcId }),
  goHome: () => set({ route: { name: 'home' } }),
  enterArc: (arcId) => {
    const arc = arcById.get(arcId)
    if (!arc) return
    if (arc.status !== 'available') return set({ route: { name: 'home' }, previewArcId: arcId })
    set({ route: { name: 'arc', arcId }, previewArcId: null, ambientArcId: null })
  },
  openPreview: (previewArcId) => set({ previewArcId }),
  closePreview: () => set({ previewArcId: null }),
}))

/** 当前所在篇章 id（大厅为 null） */
export const selectArcId = (s: RouteState) => (s.route.name === 'arc' ? s.route.arcId : null)
