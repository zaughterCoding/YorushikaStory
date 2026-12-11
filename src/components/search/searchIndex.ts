// 全馆检索的内存索引：零依赖，首次打开检索时构建一次。
// 覆盖六间展厅的全部曲目、文学原著 / 文学出处、Part 2 巡礼地标与各篇章意象。
import { ARCS, arcById } from '../../config/arcs'
import {
  albumLabelJa,
  allSongs,
  extraIntertexts,
  extraMotifGraph,
  gentouIntertexts,
  gentouLiteraryWorks,
  gentouMotifGraph,
  intertextualities,
  locations,
  motifGraph,
  natsuIntertexts,
  natsuMotifGraph,
  nininIntertexts,
  nininMotifGraph,
  plagIntertexts,
  plagMotifGraph,
} from '../../data'
import type { Intertextuality, MotifGraph } from '../../types'

export type SearchKind = 'song' | 'literature' | 'location' | 'motif'

export const KIND_LABEL: Record<SearchKind, string> = { song: '曲目', literature: '文学', location: '地标', motif: '意象' }
export const KIND_ORDER: SearchKind[] = ['song', 'literature', 'location', 'motif']

/** 快捷键提示：Apple 设备显示 ⌘K，其余显示 Ctrl K */
export const isMacLike = () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent)

/** 篇章按 Part 序排列 */
export const ARC_ORDER = [...ARCS].sort((a, b) => a.partNumber - b.partNumber).map((a) => a.id)

// ———————— 文本归一化：全角 / 半角、大小写、拉丁变音符、片假名 → 平假名 ————————

function foldChar(c: string) {
  // 只去掉拉丁字母的组合变音符（ö → o），保留日文浊点 / 半浊点（U+3099 / U+309A）
  const s = c.normalize('NFKD').replace(/[̀-ͯ]/g, '').normalize('NFKC').toLowerCase()
  return s.replace(/[ァ-ヶ]/g, (k) => String.fromCharCode(k.charCodeAt(0) - 0x60))
}

/** 归一化后的文本，以及归一化字符 → 原文 UTF-16 下标的映射（用于高亮） */
export function foldWithMap(text: string): { folded: string; map: number[] } {
  let folded = ''
  const map: number[] = []
  let i = 0
  for (const ch of text) {
    const f = foldChar(ch)
    for (let k = 0; k < f.length; k++) map.push(i)
    folded += f
    i += ch.length
  }
  map.push(text.length)
  return { folded, map }
}

export const fold = (text: string) => foldWithMap(text).folded

/** 查询词切分：空白分隔，全部命中才算匹配 */
export const tokenize = (q: string) =>
  fold(q)
    .split(/[\s　、，,]+/)
    .map((t) => t.trim())
    .filter(Boolean)

// ———————— 索引条目 ————————

interface Field {
  text: string
  w: number
}

export interface IntertextTarget {
  arcId: string
  intertextId: string
  literaryWorkId?: string
  songIds: string[]
}

export interface SearchEntry {
  key: string
  kind: SearchKind
  /** 构建顺序：同分时保持篇章 / 曲序 */
  order: number
  title: string
  titleLang?: 'ja'
  subtitle?: string
  subtitleLang?: 'ja'
  meta?: string
  /** 长文本：命中时截取片段展示 */
  body?: string
  /** 所属篇章（意象 / 文学出处可能跨多个篇章，按 Part 序） */
  arcIds: string[]
  songId?: string
  literaryWorkId?: string
  locationId?: string
  motifId?: string
  intertextTargets?: IntertextTarget[]
  fields: Field[]
}

const f = (text: string | null | undefined, w: number): Field | null => (text ? { text: fold(text), w } : null)
const fields = (...xs: (Field | null)[]) => xs.filter((x): x is Field => !!x)

/** 瑞典地名的日文 / 中文常用译名：地标数据只有英文与中文名，检索时补上片假名写法 */
const PLACE_ALIASES: Record<string, string> = {
  Stockholm: 'ストックホルム 斯德哥尔摩 スウェーデン 瑞典',
  Gotland: 'ゴットランド 哥特兰 ヴィスビュー ヴィスビー 维斯比 フォーレ島 法罗岛 スウェーデン 瑞典',
  Lund: 'ルンド 隆德 スウェーデン 瑞典',
  Jonkoping: 'ヨンショーピング イェンシェーピン 延雪平 ヴェッテルン湖 韦特恩湖 スウェーデン 瑞典',
  Linkoping: 'リンショーピング 林雪平 スウェーデン 瑞典',
  Other: 'スウェーデン 瑞典 鉄道 铁路',
}

const ARC_INTERTEXTS: [string, Intertextuality[]][] = [
  ['natsukusa', natsuIntertexts],
  ['amy-elma', intertextualities],
  ['plagiarism', plagIntertexts],
  ['gentou', gentouIntertexts],
  ['nininshou', nininIntertexts],
  ['extras', extraIntertexts],
]

const ARC_MOTIFS: [string, MotifGraph][] = [
  ['natsukusa', natsuMotifGraph],
  ['amy-elma', motifGraph],
  ['plagiarism', plagMotifGraph],
  ['gentou', gentouMotifGraph],
  ['nininshou', nininMotifGraph],
  ['extras', extraMotifGraph],
]

const stripBrackets = (s: string) => s.replace(/[《》「」『』〈〉<>"“”]/g, '').trim()

function buildIndex(): SearchEntry[] {
  const out: SearchEntry[] = []
  let order = 0

  // —— 曲目：全部篇章 ——
  for (const s of allSongs) {
    const arc = arcById.get(s.arc)
    const album = albumLabelJa(s)
    out.push({
      key: `song:${s.id}`,
      kind: 'song',
      order: order++,
      title: s.titleJa,
      titleLang: 'ja',
      subtitle: s.titleZh,
      meta: `${album} #${s.trackNumber}`,
      body: s.storySummaryZh,
      arcIds: [s.arc],
      songId: s.id,
      fields: fields(
        f(s.titleJa, 100),
        f(s.titleZh, 80),
        f(album, 30),
        f(arc ? `${arc.titleZh} ${arc.titleJa} part ${arc.partNumber}` : null, 18),
        f(s.storySummaryZh, 8),
      ),
    })
  }

  // —— 文学：Part 4 文学书架的原著档案 ——
  const shelved = new Set<string>()
  for (const w of gentouLiteraryWorks) {
    shelved.add(fold(`${w.authorZh}|${stripBrackets(w.workTitleZh)}`))
    out.push({
      key: `lit:${w.id}`,
      kind: 'literature',
      order: order++,
      title: `《${stripBrackets(w.workTitleZh)}》`,
      subtitle: w.workTitleOriginal !== w.workTitleZh ? w.workTitleOriginal : undefined,
      meta: w.authorOriginal !== w.authorZh ? `${w.authorZh} · ${w.authorOriginal} · ${w.era}` : `${w.authorZh} · ${w.era}`,
      body: w.originalQuoteZh || w.synopsisZh,
      arcIds: ['gentou'],
      literaryWorkId: w.id,
      fields: fields(
        f(w.workTitleZh, 100),
        f(w.workTitleOriginal, 90),
        f(w.authorZh, 85),
        f(w.authorOriginal, 85),
        f(w.originalQuoteZh, 12),
        f(w.synopsisZh, 8),
        f(w.nbunaReframingZh, 6),
      ),
    })
  }

  // —— 文学：各篇章互文条目里的文学出处（同一作者 + 作品去重，书架上已有的原著不重复） ——
  const sources = new Map<string, SearchEntry>()
  for (const [arcId, list] of ARC_INTERTEXTS) {
    for (const inter of list) {
      const lit = inter.literature
      if (!lit) continue
      if (lit.literaryWorkId && gentouLiteraryWorks.some((w) => w.id === lit.literaryWorkId)) continue
      const target: IntertextTarget = {
        arcId,
        intertextId: inter.id,
        literaryWorkId: lit.literaryWorkId,
        songIds: inter.references.map((r) => r.songId),
      }
      const dedupe = fold(`${lit.author}|${stripBrackets(lit.workTitle)}`)
      if (shelved.has(dedupe)) continue
      const existing = sources.get(dedupe)
      if (existing) {
        if (!existing.arcIds.includes(arcId)) existing.arcIds.push(arcId)
        existing.intertextTargets!.push(target)
        // 同一出处在其他篇章的引文 / 解读也可被检索到
        existing.fields.push(...fields(f(lit.originalQuote, 12), f(lit.connectionZh, 6), f(inter.titleZh, 10)))
        if (!existing.body && lit.originalQuote) existing.body = lit.originalQuote
        continue
      }
      const title = stripBrackets(lit.workTitle)
      const entry: SearchEntry = {
        key: `src:${dedupe}`,
        kind: 'literature',
        order: order++,
        title: title ? `《${title}》` : lit.author,
        meta: lit.author,
        body: lit.originalQuote ?? lit.connectionZh,
        arcIds: [arcId],
        intertextTargets: [target],
        fields: fields(f(lit.workTitle, 100), f(lit.author, 85), f(lit.originalQuote, 12), f(inter.titleZh, 10), f(lit.connectionZh, 6)),
      }
      sources.set(dedupe, entry)
      out.push(entry)
    }
  }
  for (const e of sources.values()) e.arcIds.sort((a, b) => ARC_ORDER.indexOf(a) - ARC_ORDER.indexOf(b))

  // —— 地标：Part 2 瑞典巡礼 ——
  for (const l of locations) {
    out.push({
      key: `loc:${l.id}`,
      kind: 'location',
      order: order++,
      title: l.nameZh,
      subtitle: l.nameEn,
      meta: l.region === 'Other' ? 'Sweden' : `${l.region} · Sweden`,
      body: l.significanceZh,
      arcIds: [l.arc || 'amy-elma'],
      locationId: l.id,
      fields: fields(f(l.nameZh, 100), f(l.nameEn, 90), f(l.region, 40), f(PLACE_ALIASES[l.region] ?? null, 35), f(l.significanceZh, 8)),
    })
  }

  // —— 意象：同一意象 id 在多个篇章出现时合并为一条，列出所属篇章 ——
  const motifs = new Map<string, SearchEntry>()
  for (const [arcId, graph] of ARC_MOTIFS) {
    for (const m of graph.nodes) {
      const existing = motifs.get(m.id)
      if (existing) {
        if (!existing.arcIds.includes(arcId)) existing.arcIds.push(arcId)
        continue
      }
      const entry: SearchEntry = {
        key: `motif:${m.id}`,
        kind: 'motif',
        order: order++,
        title: m.labelJa,
        titleLang: 'ja',
        subtitle: m.labelZh,
        body: m.descriptionZh,
        arcIds: [arcId],
        motifId: m.id,
        fields: fields(f(m.labelJa, 100), f(m.labelZh, 95), f(m.descriptionZh, 6)),
      }
      motifs.set(m.id, entry)
      out.push(entry)
    }
  }

  return out
}

let cache: SearchEntry[] | null = null
export const getSearchIndex = () => (cache ??= buildIndex())

/** 打分：每个词取命中字段的最高分（全等 > 前缀 > 包含）；任一词未命中则淘汰 */
export function scoreEntry(e: SearchEntry, tokens: string[]): number {
  let total = 0
  for (const t of tokens) {
    let best = 0
    for (const fd of e.fields) {
      const i = fd.text.indexOf(t)
      if (i < 0) continue
      const s = fd.w + (fd.text === t ? 60 : i === 0 ? 25 : 0)
      if (s > best) best = s
    }
    if (!best) return 0
    total += best
  }
  return total
}

export function search(tokens: string[]): SearchEntry[] {
  if (!tokens.length) return []
  return getSearchIndex()
    .map((e) => ({ e, s: scoreEntry(e, tokens) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.e.order - b.e.order)
    .map((x) => x.e)
}

/** 原文中命中的区间（按归一化匹配后映射回原文下标），已合并重叠 */
export function matchRanges(text: string, tokens: string[]): [number, number][] {
  if (!text || !tokens.length) return []
  const { folded, map } = foldWithMap(text)
  const ranges: [number, number][] = []
  for (const t of tokens) {
    let from = 0
    for (;;) {
      const i = folded.indexOf(t, from)
      if (i < 0) break
      ranges.push([map[i], map[i + t.length] ?? text.length])
      from = i + Math.max(1, t.length)
    }
  }
  ranges.sort((a, b) => a[0] - b[0])
  const merged: [number, number][] = []
  for (const r of ranges) {
    const last = merged[merged.length - 1]
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1])
    else merged.push([r[0], r[1]])
  }
  return merged
}

/** 长文本的命中片段：以第一个命中为中心截取，前后加省略号；未命中返回 null */
export function snippetOf(text: string | undefined, tokens: string[], radius = 26): string | null {
  if (!text) return null
  const r = matchRanges(text, tokens)[0]
  if (!r) return null
  const start = Math.max(0, r[0] - radius)
  const end = Math.min(text.length, r[1] + radius * 2)
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`
}
