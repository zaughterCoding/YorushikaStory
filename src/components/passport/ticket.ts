// 观展票根的共享常量与「保存纪念票根」：零依赖，用离屏 canvas 以 2x 分辨率绘制 PNG 并触发下载。
import { ARCS } from '../../config/arcs'

export type TicketTheme = 'light' | 'dark'

/** 票根纸色：亮色暖纸 / 深色午夜靛蓝 */
export const TICKET_PALETTE: Record<TicketTheme, { paper: string; paper2: string; ink: string; mist: string; rule: string; gold: string }> = {
  light: { paper: '#f7f1e4', paper2: '#efe5d0', ink: '#2c2722', mist: '#857b6d', rule: 'rgba(44,39,34,0.22)', gold: '#a8823a' },
  dark: { paper: '#161d33', paper2: '#1d2544', ink: '#e9e5db', mist: '#8f97ad', rule: 'rgba(233,229,219,0.2)', gold: '#e3c27a' },
}

export const STAMP_CAPTION: Record<string, string> = {
  natsukusa: '35mm · 夏草',
  'amy-elma': 'STOCKHOLM · 書信',
  plagiarism: 'SIDE A/B · 盗作',
  gentou: 'GENTOU · 幻燈',
  nininshou: '添削 · 二人称',
  extras: '45 RPM · 拾遺',
}

/** 每枚印章盖下去的倾角（固定，避免每次打开都不一样） */
export const STAMP_TILT = [-6, 4, -3, 7, -5, 3]

export const TAGLINE = '夜しか、見えないものがある。'

/** 印泥色：取展厅强调色；Part 5 用先生的朱红 */
export function stampColor(arcId: string, theme: TicketTheme) {
  if (arcId === 'nininshou') return theme === 'light' ? '#c83e37' : '#e86a63'
  const arc = ARCS.find((a) => a.id === arcId)
  return arc ? (theme === 'light' ? arc.accentColorLight : arc.accentColorDark) : '#888'
}

/** 由票号确定的条形码：[x, w] 列表与总宽 */
export function barcodeBars(seed: string, count = 32) {
  let s = (Number(seed) || 0) * 7919 + 17
  const rnd = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296
  const bars: [number, number][] = []
  let x = 0
  for (let i = 0; i < count; i++) {
    const w = [1, 1, 2, 3][Math.floor(rnd() * 4)]
    bars.push([x, w])
    x += w + 1 + Math.floor(rnd() * 2)
  }
  return { bars, width: x - 1 }
}

export interface TicketSnapshot {
  theme: TicketTheme
  ticketNumber: string
  firstVisitDate: string
  visitedArcs: string[]
  listened: number
  totalSongs: number
  /** 已盖印章的序列化 SVG（arcId → markup） */
  stampSvgs: Map<string, string>
}

const W = 960
const H = 440
const PERF = 720
const SCALE = 2
const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace'

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

/** 逐字加字距绘制（canvas letterSpacing 兼容性不齐） */
function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, gap: number, align: 'left' | 'center' = 'left') {
  const chars = [...text]
  const total = chars.reduce((w, ch) => w + ctx.measureText(ch).width, 0) + gap * (chars.length - 1)
  let cx = align === 'center' ? x - total / 2 : x
  const prev = ctx.textAlign
  ctx.textAlign = 'left'
  for (const ch of chars) {
    ctx.fillText(ch, cx, y)
    cx += ctx.measureText(ch).width + gap
  }
  ctx.textAlign = prev
}

const loadSvg = (svg: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  })

/** 把页面上的印章 <svg> 序列化为独立文件（放大到 240px，栅格化更清晰） */
export function serializeStamp(svg: SVGSVGElement) {
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('width', '240')
  clone.setAttribute('height', '240')
  clone.removeAttribute('class')
  return new XMLSerializer().serializeToString(clone)
}

export async function exportTicketPng(snap: TicketSnapshot) {
  const p = TICKET_PALETTE[snap.theme]
  const css = getComputedStyle(document.documentElement)
  const serif = css.getPropertyValue('--font-serif').trim() || 'serif'
  const display = css.getPropertyValue('--font-display').trim() || serif
  await document.fonts?.ready

  const images = new Map<string, HTMLImageElement>()
  await Promise.all(
    [...snap.stampSvgs].map(async ([id, svg]) => {
      try {
        images.set(id, await loadSvg(svg))
      } catch {
        /* 单枚失败则画成空位 */
      }
    }),
  )

  const canvas = document.createElement('canvas')
  canvas.width = W * SCALE
  canvas.height = H * SCALE
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas unavailable')
  ctx.scale(SCALE, SCALE)

  // 票面 + 撕线两端的半圆缺口
  const grad = ctx.createLinearGradient(0, 0, W, H)
  grad.addColorStop(0, p.paper)
  grad.addColorStop(1, p.paper2)
  ctx.fillStyle = grad
  rr(ctx, 0, 0, W, H, 18)
  ctx.fill()
  ctx.globalCompositeOperation = 'destination-out'
  for (const y of [0, H]) {
    ctx.beginPath()
    ctx.arc(PERF, y, 13, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalCompositeOperation = 'source-over'

  // 撕线与内框发丝线
  ctx.strokeStyle = p.rule
  ctx.lineWidth = 1.2
  ctx.setLineDash([4, 5])
  ctx.beginPath()
  ctx.moveTo(PERF, 22)
  ctx.lineTo(PERF, H - 22)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.lineWidth = 0.8
  rr(ctx, 14, 14, PERF - 30, H - 28, 10)
  ctx.stroke()
  rr(ctx, PERF + 16, 14, W - PERF - 30, H - 28, 10)
  ctx.stroke()

  // —— 主票面 ——
  ctx.textBaseline = 'alphabetic'
  ctx.fillStyle = p.mist
  ctx.font = `11px ${MONO}`
  spaced(ctx, 'YORUSHIKA ARCHIVE · EXHIBITION PASSPORT', 40, 52, 2.2)
  ctx.fillStyle = p.ink
  ctx.font = `500 30px ${serif}`
  ctx.fillText('观展集章票根', 40, 92)
  const tw = ctx.measureText('观展集章票根').width
  ctx.fillStyle = p.mist
  ctx.font = `italic 17px ${display}`
  ctx.fillText('Exhibition Ticket Stub', 40 + tw + 14, 92)

  const cellW = (PERF - 80) / 3
  const SIZE = 84
  ARCS.forEach((arc, i) => {
    const cx = 40 + cellW * (i % 3) + cellW / 2
    const top = i < 3 ? 116 : 244
    const cy = top + SIZE / 2
    const img = snap.visitedArcs.includes(arc.id) ? images.get(arc.id) : undefined
    if (img) {
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate((STAMP_TILT[i] * Math.PI) / 180)
      ctx.drawImage(img, -SIZE / 2, -SIZE / 2, SIZE, SIZE)
      ctx.restore()
    } else {
      ctx.strokeStyle = p.rule
      ctx.lineWidth = 1
      ctx.setLineDash([3, 4])
      rr(ctx, cx - 34, cy - 34, 68, 68, 10)
      ctx.stroke()
      ctx.setLineDash([])
      ctx.fillStyle = p.mist
      ctx.textAlign = 'center'
      ctx.font = `10px ${MONO}`
      ctx.fillText(`PART ${String(arc.partNumber).padStart(2, '0')}`, cx, cy - 2)
      ctx.font = `11px ${serif}`
      ctx.fillText('未入馆', cx, cy + 14)
      ctx.textAlign = 'left'
    }
    ctx.fillStyle = img ? p.ink : p.mist
    ctx.font = `10px ${MONO}`
    spaced(ctx, STAMP_CAPTION[arc.id] ?? '', cx, top + SIZE + 18, 0.8, 'center')
  })

  const complete = snap.visitedArcs.length >= ARCS.length
  ctx.fillStyle = p.ink
  ctx.font = `14px ${serif}`
  ctx.fillText(`已集印章 ${snap.visitedArcs.length} / ${ARCS.length}  ·  已聆听曲目 ${snap.listened} / ${snap.totalSongs}`, 40, 386)
  ctx.fillStyle = p.mist
  ctx.font = `13px ${serif}`
  ctx.fillText(TAGLINE, 40, 410)
  if (complete) {
    ctx.font = `13px ${serif}`
    const label = '✦ 全馆巡礼达成'
    const w = ctx.measureText(label).width + 28
    ctx.strokeStyle = p.gold
    ctx.lineWidth = 1
    rr(ctx, PERF - 40 - w, 368, w, 28, 14)
    ctx.stroke()
    ctx.fillStyle = p.gold
    ctx.textAlign = 'center'
    ctx.fillText(label, PERF - 40 - w / 2, 387)
    ctx.textAlign = 'left'
  }

  // —— 存根 ——
  const sx = PERF + (W - PERF) / 2
  ctx.textAlign = 'center'
  ctx.fillStyle = p.mist
  ctx.font = `11px ${MONO}`
  spaced(ctx, 'ADMISSION', sx, 58, 4, 'center')
  ctx.font = `12px ${serif}`
  ctx.fillText('入馆券 · 常设展', sx, 82)
  ctx.font = `11px ${MONO}`
  ctx.fillText('No.', sx, 128)
  ctx.fillStyle = p.ink
  ctx.font = `600 46px ${display}`
  ctx.fillText(snap.ticketNumber, sx, 174)
  ctx.fillStyle = p.mist
  ctx.font = `11px ${serif}`
  ctx.fillText('初次入馆', sx, 212)
  ctx.fillStyle = p.ink
  ctx.font = `16px ${MONO}`
  ctx.fillText(snap.firstVisitDate, sx, 236)

  const { bars, width } = barcodeBars(snap.ticketNumber)
  const bw = 168
  const k = bw / width
  ctx.fillStyle = p.ink
  ctx.globalAlpha = 0.75
  for (const [x, w] of bars) ctx.fillRect(sx - bw / 2 + x * k, 282, w * k, 50)
  ctx.globalAlpha = 1
  ctx.fillStyle = p.mist
  ctx.font = `10px ${MONO}`
  spaced(ctx, `YRSK ${snap.ticketNumber}`, sx, 350, 3, 'center')
  ctx.font = `10px ${serif}`
  ctx.fillText('ヨルシカ 文学・音楽アーカイブ', sx, 404)
  ctx.textAlign = 'left'

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
  if (!blob) throw new Error('export failed')
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'yorushika-archive-ticket.png'
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
