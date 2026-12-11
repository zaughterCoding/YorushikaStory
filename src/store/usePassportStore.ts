// 观展集章票根：本地记录走过的展厅、听过的曲目、初次入馆日期与票号（localStorage，不上传任何数据）。
// 进入篇章（App · useArcLifecycle）与曲目真正开始播放（usePlayerStore · playing 事件）时自动盖章。
import { create } from 'zustand'
import { ARCS } from '../config/arcs'
import { allSongById } from '../data'

const KEY = 'yorushika-passport-v1'
const ARC_IDS: ReadonlySet<string> = new Set(ARCS.map((a) => a.id))

interface PassportData {
  visitedArcs: string[]
  listenedSongIds: string[]
  /** YYYY.MM.DD */
  firstVisitDate: string
  /** 4 位票号，首次入馆时生成一次 */
  ticketNumber: string
}

interface PassportState extends PassportData {
  /** 票根浮层（不持久化） */
  open: boolean
  recordArcVisit: (arcId: string) => void
  recordSongListen: (songId: string | null | undefined) => void
  openTicket: () => void
  closeTicket: () => void
}

const pad = (n: number) => String(n).padStart(2, '0')
const today = () => {
  const d = new Date()
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())}`
}

const strings = (v: unknown, valid: (s: string) => boolean) =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && valid(x)))] : []

function read(): PassportData {
  let raw: Partial<Record<keyof PassportData, unknown>> | null = null
  try {
    raw = JSON.parse(localStorage.getItem(KEY) ?? 'null')
  } catch {
    /* 损坏或不可读：重新发一张票 */
  }
  const date = raw?.firstVisitDate
  const ticket = raw?.ticketNumber
  const data: PassportData = {
    visitedArcs: strings(raw?.visitedArcs, (id) => ARC_IDS.has(id)),
    listenedSongIds: strings(raw?.listenedSongIds, (id) => allSongById.has(id)),
    firstVisitDate: typeof date === 'string' && /^\d{4}\.\d{2}\.\d{2}$/.test(date) ? date : today(),
    ticketNumber: typeof ticket === 'string' && /^\d{4}$/.test(ticket) ? ticket : String(Math.floor(Math.random() * 10000)).padStart(4, '0'),
  }
  write(data)
  return data
}

function write({ visitedArcs, listenedSongIds, firstVisitDate, ticketNumber }: PassportData) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ visitedArcs, listenedSongIds, firstVisitDate, ticketNumber }))
  } catch {
    /* 隐私模式等场景写入失败无妨 */
  }
}

export const usePassportStore = create<PassportState>()((set, get) => ({
  ...read(),
  open: false,
  recordArcVisit: (arcId) => {
    if (!ARC_IDS.has(arcId) || get().visitedArcs.includes(arcId)) return
    set({ visitedArcs: [...get().visitedArcs, arcId] })
    write(get())
  },
  recordSongListen: (songId) => {
    if (!songId || !allSongById.has(songId) || get().listenedSongIds.includes(songId)) return
    set({ listenedSongIds: [...get().listenedSongIds, songId] })
    write(get())
  },
  openTicket: () => set({ open: true }),
  closeTicket: () => set({ open: false }),
}))
