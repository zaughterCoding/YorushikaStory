// 顶层路由：Home 档案总大厅 ↔ 各篇章展厅。篇章内的四个视图仍由 useArchiveStore.view 管理。
//
// Hash 路由表（GitHub Pages 无需服务端路由）：
//   #/                          Home 总大厅
//   #/arc/amy-elma/<view>       Part 2 · 时空书信（view = letters | intertext | pilgrimage | archive）
//   #/arc/amy-elma              同上，沿用当前视图
//   #/letters 等 v1.0 旧链接     自动重定向到 #/arc/amy-elma/<view>
//   #/arc/<未开放篇章>           回到大厅并打开该篇章的预告浮层
//   其他任意 hash               回到大厅（绝不 404）
import { create } from 'zustand'
import { arcById, DEFAULT_ARC_ID } from '../config/arcs'
import type { ViewId } from '../types'

export type Route = { name: 'home' } | { name: 'arc'; arcId: string }

const VIEWS: ViewId[] = ['letters', 'intertext', 'pilgrimage', 'archive']
const isView = (v: string | undefined): v is ViewId => !!v && (VIEWS as string[]).includes(v)

export interface ParsedHash {
  route: Route
  /** 篇章内视图；undefined 表示沿用当前视图 */
  view?: ViewId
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
    if (arc?.status === 'available') return { route: { name: 'arc', arcId: arc.id }, view: isView(parts[2]) ? parts[2] : undefined }
    if (arc) return { route: { name: 'home' }, previewArcId: arc.id }
  }
  return { route: { name: 'home' } }
}

/** 规范化 hash：大厅为 #/，篇章为 #/arc/<id>/<view> */
export const canonicalHash = (route: Route, view: ViewId) => (route.name === 'home' ? '#/' : `#/arc/${route.arcId}/${view}`)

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
