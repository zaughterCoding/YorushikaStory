#!/usr/bin/env node
// 数据体检脚本：检查各篇章 JSON（src/data/arcs/natsukusa、amy-elma、plagiarism、gentou、nininshou、extras）的语法、ID 唯一性、跨文件引用与双向一致性。
// 用法：node scripts/validate-data.mjs   （有 error 时以退出码 1 结束，可接入 CI）
import { readFileSync, existsSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'data', 'arcs', 'amy-elma')
const PUBLIC_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'public')
const errors = []
const warnings = []
let infos = []
const err = (m) => errors.push(m)
const warn = (m) => warnings.push(m)

function load(name, dir = DATA_DIR) {
  try {
    return JSON.parse(readFileSync(join(dir, name), 'utf8'))
  } catch (e) {
    err(`[${name}] JSON 解析失败：${e.message}`)
    return null
  }
}

const songs = load('songs.json')
const locations = load('locations.json')
const letters = load('letters.json')
const inters = load('intertextuality.json')
const motifs = load('motifs.json')

if (errors.length) {
  report()
  process.exit(1)
}

function indexById(list, file) {
  const map = new Map()
  for (const item of list) {
    if (!item.id) err(`[${file}] 存在缺少 id 的条目`)
    else if (map.has(item.id)) err(`[${file}] 重复 id：${item.id}`)
    else map.set(item.id, item)
  }
  return map
}

const songMap = indexById(songs, 'songs.json')
const locMap = indexById(locations, 'locations.json')
const letterMap = indexById(letters, 'letters.json')
const interMap = indexById(inters, 'intertextuality.json')
const motifMap = indexById(motifs.nodes, 'motifs.json#nodes')

const ref = (file, owner, field, id, map, target) => {
  if (!map.has(id)) err(`[${file}] ${owner}.${field} → "${id}" 在 ${target} 中不存在（断链）`)
}
const enumCheck = (file, owner, field, value, allowed) => {
  if (!allowed.includes(value)) err(`[${file}] ${owner}.${field} = "${value}" 不在允许值 ${JSON.stringify(allowed)} 中`)
}
const arcCheck = (file, item) => {
  if (!('arc' in item) || !item.arc) err(`[${file}] ${item.id} 缺少 arc 字段`)
}

// ---------- songs ----------
for (const s of songs) {
  arcCheck('songs.json', s)
  enumCheck('songs.json', s.id, 'perspective', s.perspective, ['amy', 'elma'])
  for (const id of s.locationIds ?? []) ref('songs.json', s.id, 'locationIds', id, locMap, 'locations.json')
  for (const id of s.motifIds ?? []) ref('songs.json', s.id, 'motifIds', id, motifMap, 'motifs.json')
  if (s.pairedSongId) {
    ref('songs.json', s.id, 'pairedSongId', s.pairedSongId, songMap, 'songs.json')
    const p = songMap.get(s.pairedSongId)
    if (p && p.pairedSongId !== s.id) warn(`[songs.json] 配对不对称：${s.id} → ${s.pairedSongId}，但对方指向 ${p.pairedSongId}`)
  }
}
for (const s of songs) {
  if (s.bilibiliPage != null && !(Number.isInteger(s.bilibiliPage) && s.bilibiliPage >= 1))
    err(`[songs.json] ${s.id}.bilibiliPage 应为 ≥1 的整数，实际为 ${JSON.stringify(s.bilibiliPage)}`)
  if (s.bilibiliPage != null && !s.bilibiliBvid) warn(`[songs.json] ${s.id} 填了 bilibiliPage 但没有 bilibiliBvid`)
}
const noBvid = songs.filter((s) => !s.bilibiliBvid)
infos = [
  `bilibiliBvid 覆盖：${songs.length - noBvid.length}/${songs.length}，其余 ${noBvid.length} 首将回退为「B 站搜索」按钮`,
  `实景图覆盖：${locations.filter((l) => l.photo).length}/${locations.length}，其余显示「复古空白明信片」`,
  `Part 2 歌词切片待校对：${inters.flatMap((i) => i.references).filter((r) => r.lyricVerified === false).length} 处（见 src/data/arcs/amy-elma/LYRICS_CHECKLIST.md）`,
]

// ---------- locations ----------
for (const l of locations) {
  arcCheck('locations.json', l)
  enumCheck('locations.json', l.id, 'confidence', l.confidence, ['verified', 'assumed', 'speculative'])
  if (typeof l.lat !== 'number' || typeof l.lng !== 'number') err(`[locations.json] ${l.id} 坐标非数字`)
  else if (l.lat < 55 || l.lat > 69.5 || l.lng < 10.5 || l.lng > 24.5) warn(`[locations.json] ${l.id} 坐标 (${l.lat}, ${l.lng}) 超出瑞典范围`)
  for (const p of l.visitedBy ?? []) enumCheck('locations.json', l.id, 'visitedBy', p, ['amy', 'elma'])
  if (l.photo != null) {
    const p = l.photo
    const F = 'locations.json'
    if (typeof p.url !== 'string' || !/^images\/locations\/[\w-]+\.webp$/.test(p.url))
      err(`[${F}] ${l.id}.photo.url 应为 images/locations/<id>.webp 形式的本地相对路径（禁止外链），实际为 ${JSON.stringify(p.url)}`)
    else {
      const file = join(PUBLIC_DIR, p.url)
      if (!existsSync(file)) err(`[${F}] ${l.id}.photo.url → public/${p.url} 文件不存在`)
      else if (statSync(file).size > 160 * 1024) warn(`[${F}] ${l.id} 实景图 ${(statSync(file).size / 1024).toFixed(0)}KB，超过 150KB 目标`)
    }
    if (!p.credit) err(`[${F}] ${l.id}.photo 缺少 credit 署名`)
    if (!/^(CC0|Public Domain|CC BY(-SA)? \d(\.\d)?)$/.test(p.license ?? ''))
      err(`[${F}] ${l.id}.photo.license = ${JSON.stringify(p.license)} 不是允许的自由协议`)
  }
  for (const id of l.relatedSongIds ?? []) {
    ref('locations.json', l.id, 'relatedSongIds', id, songMap, 'songs.json')
    const s = songMap.get(id)
    if (s && !s.locationIds.includes(l.id)) warn(`[双向] ${l.id}.relatedSongIds 含 ${id}，但该曲 locationIds 未含此地点`)
  }
}
for (const s of songs) {
  for (const lid of s.locationIds ?? []) {
    const l = locMap.get(lid)
    if (l && !l.relatedSongIds.includes(s.id)) warn(`[双向] ${s.id}.locationIds 含 ${lid}，但该地点 relatedSongIds 未含此曲`)
    if (l && !l.visitedBy.includes(s.perspective)) warn(`[语义] ${s.id}（${s.perspective}）关联 ${lid}，但该地点 visitedBy 不含 ${s.perspective}`)
  }
}

// ---------- letters ----------
for (const t of letters) {
  arcCheck('letters.json', t)
  enumCheck('letters.json', t.id, 'author', t.author, ['amy', 'elma'])
  if (t.locationId !== null) ref('letters.json', t.id, 'locationId', t.locationId, locMap, 'locations.json')
  for (const id of t.relatedSongIds ?? []) ref('letters.json', t.id, 'relatedSongIds', id, songMap, 'songs.json')
  for (const id of t.echoLetterIds ?? []) {
    ref('letters.json', t.id, 'echoLetterIds', id, letterMap, 'letters.json')
    const e = letterMap.get(id)
    if (e && e.author === t.author) warn(`[letters.json] ${t.id} 的呼应篇 ${id} 与自身同一视角`)
    if (e && !(e.echoLetterIds ?? []).includes(t.id)) warn(`[双向] ${t.id} → ${id} 呼应，但 ${id}.echoLetterIds 未回指`)
  }
}
const orders = letters.map((l) => l.order)
if (new Set(orders).size !== orders.length) err('[letters.json] order 存在重复')

// ---------- intertextuality ----------
for (const i of inters) {
  arcCheck('intertextuality.json', i)
  enumCheck('intertextuality.json', i.id, 'type', i.type, ['song_echo', 'literature', 'both'])
  if (!Array.isArray(i.references) || i.references.length < 2) warn(`[intertextuality.json] ${i.id} references 少于 2 条`)
  for (const r of i.references ?? []) {
    ref('intertextuality.json', i.id, 'references.songId', r.songId, songMap, 'songs.json')
    if (r.timestampSec !== null && typeof r.timestampSec !== 'number') err(`[intertextuality.json] ${i.id} timestampSec 类型错误`)
    if ('lyricVerified' in r && typeof r.lyricVerified !== 'boolean') err(`[intertextuality.json] ${i.id} lyricVerified 应为布尔值`)
  }
  for (const id of i.motifIds ?? []) ref('intertextuality.json', i.id, 'motifIds', id, motifMap, 'motifs.json')
  if (i.type === 'song_echo' && i.literature) warn(`[intertextuality.json] ${i.id} type=song_echo 却带有 literature`)
  if ((i.type === 'literature' || i.type === 'both') && !i.literature) err(`[intertextuality.json] ${i.id} type=${i.type} 但 literature 为 null`)
}

// ---------- motifs ----------
for (const m of motifs.nodes) {
  enumCheck('motifs.json', m.id, 'category', m.category, ['season', 'color', 'object', 'concept', 'emotion'])
}
const graphNode = new Map([...motifMap, ...songMap])
const linkKeys = new Set()
for (const [idx, k] of motifs.links.entries()) {
  for (const end of ['source', 'target']) {
    if (!graphNode.has(k[end])) err(`[motifs.json] links[${idx}].${end} → "${k[end]}" 既不是意象节点也不是曲目（断链）`)
  }
  const key = [k.source, k.target].sort().join('|')
  if (linkKeys.has(key)) warn(`[motifs.json] 重复连线：${key}`)
  linkKeys.add(key)
  const s = songMap.get(k.target) ?? songMap.get(k.source)
  const m = motifMap.get(k.source) ?? motifMap.get(k.target)
  if (s && m && !s.motifIds.includes(m.id)) warn(`[语义] 图谱连线 ${m.id} → ${s.id}，但该曲 motifIds 不含 ${m.id}`)
}
const linked = new Set(motifs.links.flatMap((k) => [k.source, k.target]))
for (const m of motifs.nodes) if (!linked.has(m.id)) warn(`[motifs.json] 意象 ${m.id} 是孤立节点`)

// ---------- tourStops.ts（导览脚本，TS 源文件中以正则抽取引用） ----------
{
  const src = readFileSync(join(DATA_DIR, '..', '..', 'tourStops.ts'), 'utf8')
  const blocks = src.split(/\bid:\s*'(tour-[\w-]+)'/).slice(1)
  const F = 'tourStops.ts'
  const field = (body, key) => body.match(new RegExp(`\\b${key}:\\s*'([^']+)'`))?.[1]
  if (!blocks.length) err(`[${F}] 未解析到任何导览站`)
  for (let i = 0; i < blocks.length; i += 2) {
    const id = blocks[i]
    const body = blocks[i + 1]
    const letterId = field(body, 'letterId')
    const locationId = field(body, 'locationId')
    const songId = field(body, 'songId')
    const intertextId = field(body, 'intertextId')
    if (!letterId || !locationId || !songId) {
      err(`[${F}] ${id} 缺少 letterId / locationId / songId`)
      continue
    }
    ref(F, id, 'letterId', letterId, letterMap, 'letters.json')
    ref(F, id, 'locationId', locationId, locMap, 'locations.json')
    ref(F, id, 'songId', songId, songMap, 'songs.json')
    if (intertextId) ref(F, id, 'intertextId', intertextId, interMap, 'intertextuality.json')
    const letter = letterMap.get(letterId)
    const song = songMap.get(songId)
    const inter = intertextId && interMap.get(intertextId)
    if (letter && !letter.relatedSongIds.includes(songId)) warn(`[${F}] ${id}：曲目 ${songId} 不在书信 ${letterId} 的 relatedSongIds 中`)
    // 曲目没有取景地（如在日本写下的《4/10》）时，导览站的地点只是地图落点，不做一致性检查
    if (song && song.locationIds.length && !song.locationIds.includes(locationId)) warn(`[${F}] ${id}：地点 ${locationId} 不是曲目 ${songId} 的取景地`)
    if (inter && !inter.references.some((r) => r.songId === songId)) warn(`[${F}] ${id}：互文 ${intertextId} 未引用曲目 ${songId}`)
  }
  infos.push(`导览脚本：${blocks.length / 2} 站`)
}

// ---------- 覆盖率 ----------
const usedMotifs = new Set([...songs.flatMap((s) => s.motifIds), ...inters.flatMap((i) => i.motifIds)])
for (const m of motifs.nodes) if (!usedMotifs.has(m.id)) warn(`[覆盖] 意象 ${m.id} 未被任何曲目/互文引用`)
const usedLocs = new Set([...songs.flatMap((s) => s.locationIds), ...letters.map((l) => l.locationId).filter(Boolean)])
for (const l of locations) if (!usedLocs.has(l.id)) warn(`[覆盖] 地点 ${l.id} 未被任何曲目/书信引用`)

// ==================== Part 3 · plagiarism ====================
const P3_DIR = join(DATA_DIR, '..', 'plagiarism')
const p3 = {
  songs: load('songs.json', P3_DIR),
  chapters: load('chapters.json', P3_DIR),
  inters: load('intertextuality.json', P3_DIR),
  motifs: load('motifs.json', P3_DIR),
}
if (Object.values(p3).every(Boolean)) {
  const F = (f) => `plagiarism/${f}`
  const pSong = indexById(p3.songs, F('songs.json'))
  const pChap = indexById(p3.chapters, F('chapters.json'))
  indexById(p3.inters, F('intertextuality.json'))
  const pMotif = indexById(p3.motifs.nodes, F('motifs.json#nodes'))
  // 跨篇章 id 冲突
  for (const id of pSong.keys()) if (songMap.has(id)) err(`[${F('songs.json')}] id ${id} 与 Part 2 曲目冲突`)

  for (const s of p3.songs) {
    const f = F('songs.json')
    if (s.arc !== 'plagiarism') err(`[${f}] ${s.id}.arc 应为 "plagiarism"`)
    enumCheck(f, s.id, 'side', s.side, ['A', 'B'])
    enumCheck(f, s.id, 'perspective', s.perspective, ['thief', 'narrator'])
    enumCheck(f, s.id, 'album', s.album, ['plagiarism', 'creation'])
    if ((s.side === 'A') !== (s.album === 'plagiarism')) err(`[${f}] ${s.id} side=${s.side} 与 album=${s.album} 不匹配`)
    for (const id of s.motifIds ?? []) ref(f, s.id, 'motifIds', id, pMotif, F('motifs.json'))
    for (const id of s.chapterIds ?? []) {
      ref(f, s.id, 'chapterIds', id, pChap, F('chapters.json'))
      const c = pChap.get(id)
      if (c && !c.relatedSongIds.includes(s.id)) warn(`[双向] ${s.id}.chapterIds 含 ${id}，但该章 relatedSongIds 未含此曲`)
    }
    for (const id of s.relatedSongIds ?? []) {
      ref(f, s.id, 'relatedSongIds', id, pSong, F('songs.json'))
      if (id === s.id) err(`[${f}] ${s.id}.relatedSongIds 指向自身`)
      const o = pSong.get(id)
      if (o && !(o.relatedSongIds ?? []).includes(s.id)) warn(`[双向] ${s.id}.relatedSongIds 含 ${id}，但 ${id}.relatedSongIds 未回指`)
    }
  }
  for (const side of ['A', 'B']) {
    const nums = p3.songs.filter((s) => s.side === side).map((s) => s.trackNumber).sort((a, b) => a - b)
    if (nums.some((n, i) => n !== i + 1)) err(`[${F('songs.json')}] Side ${side} 曲序不连续：${nums.join(',')}`)
  }

  for (const c of p3.chapters) {
    const f = F('chapters.json')
    if (c.arc !== 'plagiarism') err(`[${f}] ${c.id}.arc 应为 "plagiarism"`)
    enumCheck(f, c.id, 'side', c.side, ['A', 'B'])
    enumCheck(f, c.id, 'perspective', c.perspective, ['thief', 'narrator', 'boy'])
    if (typeof c.excerptJa !== 'string') err(`[${f}] ${c.id}.excerptJa 应为字符串（无可核实原文时留空）`)
    for (const k of ['eraLabel', 'titleJa', 'titleZh', 'summaryZh']) if (!c[k]) err(`[${f}] ${c.id}.${k} 为空`)
    for (const id of c.relatedSongIds ?? []) {
      ref(f, c.id, 'relatedSongIds', id, pSong, F('songs.json'))
      const s = pSong.get(id)
      if (s && !s.chapterIds.includes(c.id)) warn(`[双向] ${c.id}.relatedSongIds 含 ${id}，但该曲 chapterIds 未含此章`)
    }
    for (const id of c.echoChapterIds ?? []) {
      ref(f, c.id, 'echoChapterIds', id, pChap, F('chapters.json'))
      const e = pChap.get(id)
      if (e && !e.echoChapterIds.includes(c.id)) warn(`[双向] ${c.id} → ${id} 呼应，但 ${id}.echoChapterIds 未回指`)
    }
  }
  const pOrders = p3.chapters.map((c) => c.order)
  if (new Set(pOrders).size !== pOrders.length) err(`[${F('chapters.json')}] order 存在重复`)

  for (const i of p3.inters) {
    const f = F('intertextuality.json')
    enumCheck(f, i.id, 'arc', i.arc, ['plagiarism', 'cross-arc'])
    enumCheck(f, i.id, 'type', i.type, ['song_echo', 'literature', 'both', 'classical_homage'])
    let crossRefs = 0
    for (const r of i.references ?? []) {
      if (pSong.has(r.songId)) continue
      if (songMap.has(r.songId)) crossRefs++
      else err(`[${f}] ${i.id}.references.songId → "${r.songId}" 在两个篇章的 songs.json 中都不存在（断链）`)
    }
    if (crossRefs && i.arc !== 'cross-arc') err(`[${f}] ${i.id} 引用了 Part 2 曲目，但 arc 不是 "cross-arc"`)
    if (!crossRefs && i.arc === 'cross-arc') warn(`[${f}] ${i.id} arc=cross-arc 却没有引用其他篇章的曲目`)
    for (const id of i.motifIds ?? []) ref(f, i.id, 'motifIds', id, pMotif, F('motifs.json'))
    if (i.type === 'classical_homage' && !i.classicalMusic) err(`[${f}] ${i.id} type=classical_homage 但 classicalMusic 为空`)
    if ((i.type === 'literature' || i.type === 'both') && !i.literature) err(`[${f}] ${i.id} type=${i.type} 但 literature 为 null`)
    if (i.type === 'song_echo' && (i.literature || i.classicalMusic)) warn(`[${f}] ${i.id} type=song_echo 却带有 literature / classicalMusic`)
    if (i.type !== 'classical_homage' && i.classicalMusic) warn(`[${f}] ${i.id} 带有 classicalMusic，但 type=${i.type}`)
  }

  const f = F('motifs.json')
  for (const m of p3.motifs.nodes) enumCheck(f, m.id, 'category', m.category, ['season', 'color', 'object', 'concept', 'emotion'])
  const pGraph = new Map([...pMotif, ...pSong])
  const pKeys = new Set()
  for (const [idx, k] of p3.motifs.links.entries()) {
    for (const end of ['source', 'target']) if (!pGraph.has(k[end])) err(`[${f}] links[${idx}].${end} → "${k[end]}" 既不是意象节点也不是曲目（断链）`)
    const key = [k.source, k.target].sort().join('|')
    if (pKeys.has(key)) warn(`[${f}] 重复连线：${key}`)
    pKeys.add(key)
    const s = pSong.get(k.target) ?? pSong.get(k.source)
    const m = pMotif.get(k.source) ?? pMotif.get(k.target)
    if (s && m && !s.motifIds.includes(m.id)) warn(`[语义] ${f} 连线 ${m.id} → ${s.id}，但该曲 motifIds 不含 ${m.id}`)
  }
  const pLinked = new Set(p3.motifs.links.flatMap((k) => [k.source, k.target]))
  for (const m of p3.motifs.nodes) if (!pLinked.has(m.id)) warn(`[${f}] 意象 ${m.id} 是孤立节点`)
  const pUsed = new Set([...p3.songs.flatMap((s) => s.motifIds), ...p3.inters.flatMap((i) => i.motifIds)])
  for (const m of p3.motifs.nodes) if (!pUsed.has(m.id)) warn(`[覆盖] Part 3 意象 ${m.id} 未被任何曲目/互文引用`)
  // 同 id 意象跨篇章共享：两边的名字应一致（descriptionZh 可各自不同），否则「跨篇章共通意象」会显示两个名字
  for (const m of p3.motifs.nodes) {
    const p2 = motifMap.get(m.id)
    if (p2 && p2.labelZh !== m.labelZh) warn(`[共通意象] ${m.id} 中文名不一致：Part 2「${p2.labelZh}」/ Part 3「${m.labelZh}」`)
    if (p2 && p2.labelJa !== m.labelJa) infos.push(`共通意象 ${m.id} 日文名不同：Part 2「${p2.labelJa}」/ Part 3「${m.labelJa}」`)
  }

  // Part 3 导览脚本（存在时才检查）
  const tourFile = join(P3_DIR, 'tourStops.ts')
  if (existsSync(tourFile)) {
    const src = readFileSync(tourFile, 'utf8')
    const pInter = new Map(p3.inters.map((i) => [i.id, i]))
    const blocks = src.split(/\bid:\s*'(tour-[\w-]+)'/).slice(1)
    const T = 'plagiarism/tourStops.ts'
    if (!blocks.length) err(`[${T}] 未解析到任何导览站`)
    for (let i = 0; i < blocks.length; i += 2) {
      const id = blocks[i]
      const body = blocks[i + 1]
      const field = (key) => body.match(new RegExp(`\\b${key}:\\s*'([^']+)'`))?.[1]
      const chapterId = field('chapterId')
      const songId = field('songId')
      const intertextId = field('intertextId')
      if (!chapterId || !songId) {
        err(`[${T}] ${id} 缺少 chapterId / songId`)
        continue
      }
      ref(T, id, 'chapterId', chapterId, pChap, F('chapters.json'))
      ref(T, id, 'songId', songId, pSong, F('songs.json'))
      if (intertextId) ref(T, id, 'intertextId', intertextId, pInter, F('intertextuality.json'))
      const inter = intertextId && pInter.get(intertextId)
      if (inter && !inter.references.some((r) => r.songId === songId)) warn(`[${T}] ${id}：互文 ${intertextId} 未引用曲目 ${songId}`)
    }
    infos.push(`Part 3 导览脚本：${blocks.length / 2} 站`)
  }

  infos.push(
    `Part 3 歌词切片待校对：${p3.inters.flatMap((i) => i.references).filter((r) => r.lyricVerified === false).length} 处（见 src/data/arcs/plagiarism/LYRICS_CHECKLIST.md）`,
    `Part 3：songs ${p3.songs.length}（A ${p3.songs.filter((s) => s.side === 'A').length} / B ${p3.songs.filter((s) => s.side === 'B').length}）· chapters ${p3.chapters.length} · intertextuality ${p3.inters.length} · motifs ${p3.motifs.nodes.length} nodes / ${p3.motifs.links.length} links`,
    `Part 3 与 Part 2 共享意象：${p3.motifs.nodes.filter((m) => motifMap.has(m.id)).map((m) => m.id).join(', ')}`,
  )
}

// ==================== Part 4 · gentou ====================
const P4_DIR = join(DATA_DIR, '..', 'gentou')
const p4 = {
  songs: load('songs.json', P4_DIR),
  works: load('literaryWorks.json', P4_DIR),
  inters: load('intertextuality.json', P4_DIR),
  motifs: load('motifs.json', P4_DIR),
}
if (Object.values(p4).every(Boolean)) {
  const F = (f) => `gentou/${f}`
  const gSong = indexById(p4.songs, F('songs.json'))
  const gWork = indexById(p4.works, F('literaryWorks.json'))
  indexById(p4.inters, F('intertextuality.json'))
  const gMotif = indexById(p4.motifs.nodes, F('motifs.json#nodes'))
  const p3Songs = new Map((p3.songs ?? []).map((s) => [s.id, s]))
  for (const id of gSong.keys()) if (songMap.has(id) || p3Songs.has(id)) err(`[${F('songs.json')}] id ${id} 与其他篇章曲目冲突`)

  const CHAPTERS = ['summer-portrait', 'dancing-animals']
  const VISUALS = ['sunlight', 'horizon', 'birds', 'flowers', 'snow', 'moon', 'flame', 'prism', 'wind', 'waves', 'shadow', 'maze']
  {
    const f = F('songs.json')
    for (const s of p4.songs) {
      if (s.arc !== 'gentou') err(`[${f}] ${s.id}.arc 应为 "gentou"`)
      if (s.album !== 'gentou') err(`[${f}] ${s.id}.album 应为 "gentou"`)
      enumCheck(f, s.id, 'chapter', s.chapter, CHAPTERS)
      enumCheck(f, s.id, 'releaseType', s.releaseType, ['digital', 'artbook_only'])
      enumCheck(f, s.id, 'visualMotif', s.visualMotif, VISUALS)
      if (typeof s.isInstrumental !== 'boolean') err(`[${f}] ${s.id}.isInstrumental 应为布尔值`)
      if (!Array.isArray(s.palette) || s.palette.length !== 3 || !s.palette.every((c) => /^#[0-9A-Fa-f]{6}$/.test(c)))
        err(`[${f}] ${s.id}.palette 应为 3 个 #RRGGBB 颜色，实际为 ${JSON.stringify(s.palette)}`)
      for (const k of ['titleJa', 'titleZh', 'storySummaryZh']) if (!s[k]) err(`[${f}] ${s.id}.${k} 为空`)
      for (const id of s.motifIds ?? []) ref(f, s.id, 'motifIds', id, gMotif, F('motifs.json'))
      for (const id of s.literaryWorkIds ?? []) {
        ref(f, s.id, 'literaryWorkIds', id, gWork, F('literaryWorks.json'))
        const w = gWork.get(id)
        if (w && !w.relatedSongIds.includes(s.id)) warn(`[双向] ${s.id}.literaryWorkIds 含 ${id}，但该作品 relatedSongIds 未含此曲`)
      }
      for (const id of s.relatedSongIds ?? []) {
        ref(f, s.id, 'relatedSongIds', id, gSong, f)
        if (id === s.id) err(`[${f}] ${s.id}.relatedSongIds 指向自身`)
        const o = gSong.get(id)
        if (o && !(o.relatedSongIds ?? []).includes(s.id)) warn(`[双向] ${s.id}.relatedSongIds 含 ${id}，但 ${id}.relatedSongIds 未回指`)
      }
    }
    const sorted = [...p4.songs].sort((a, b) => a.trackNumber - b.trackNumber)
    if (sorted.some((s, i) => s.trackNumber !== i + 1)) err(`[${f}] 曲序不连续：${sorted.map((s) => s.trackNumber).join(',')}`)
    // 章节按曲序连续：第 1 章全部排在第 2 章之前
    const chapIdx = sorted.map((s) => CHAPTERS.indexOf(s.chapter))
    if (chapIdx.some((c, i) => i && c < chapIdx[i - 1])) err(`[${f}] 章节与曲序交错：第 1 章曲目应全部排在第 2 章之前`)
  }

  {
    const f = F('literaryWorks.json')
    for (const w of p4.works) {
      if (w.arc !== 'gentou') err(`[${f}] ${w.id}.arc 应为 "gentou"`)
      enumCheck(f, w.id, 'region', w.region, ['japan', 'world'])
      for (const k of ['authorZh', 'authorOriginal', 'workTitleZh', 'workTitleOriginal', 'era', 'originalQuoteZh', 'synopsisZh', 'nbunaReframingZh'])
        if (!w[k]) err(`[${f}] ${w.id}.${k} 为空`)
      for (const id of w.motifIds ?? []) ref(f, w.id, 'motifIds', id, gMotif, F('motifs.json'))
      if (!w.relatedSongIds?.length) warn(`[${f}] ${w.id} 未关联任何曲目`)
      for (const id of w.relatedSongIds ?? []) {
        ref(f, w.id, 'relatedSongIds', id, gSong, F('songs.json'))
        const s = gSong.get(id)
        if (s && !s.literaryWorkIds.includes(w.id)) warn(`[双向] ${w.id}.relatedSongIds 含 ${id}，但该曲 literaryWorkIds 未含此作品`)
      }
    }
  }

  {
    const f = F('intertextuality.json')
    for (const i of p4.inters) {
      enumCheck(f, i.id, 'arc', i.arc, ['gentou', 'cross-arc'])
      enumCheck(f, i.id, 'type', i.type, ['song_echo', 'literature', 'both'])
      let crossRefs = 0
      for (const r of i.references ?? []) {
        if (r.timestampSec !== null && typeof r.timestampSec !== 'number') err(`[${f}] ${i.id} timestampSec 类型错误`)
        if ('lyricVerified' in r && typeof r.lyricVerified !== 'boolean') err(`[${f}] ${i.id} lyricVerified 应为布尔值`)
        const own = gSong.get(r.songId)
        const other = songMap.get(r.songId) ?? p3Songs.get(r.songId)
        if (own || other) {
          if (!own) crossRefs++
          if ((own ?? other).isInstrumental && r.lyricJa) warn(`[${f}] ${i.id}：纯音乐 ${r.songId} 却带有歌词切片`)
        } else err(`[${f}] ${i.id}.references.songId → "${r.songId}" 在各篇章 songs.json 中都不存在（断链）`)
      }
      if (crossRefs && i.arc !== 'cross-arc') err(`[${f}] ${i.id} 引用了其他篇章曲目，但 arc 不是 "cross-arc"`)
      if (!crossRefs && i.arc === 'cross-arc') warn(`[${f}] ${i.id} arc=cross-arc 却没有引用其他篇章的曲目`)
      for (const id of i.motifIds ?? []) ref(f, i.id, 'motifIds', id, gMotif, F('motifs.json'))
      if ((i.type === 'literature' || i.type === 'both') && !i.literature) err(`[${f}] ${i.id} type=${i.type} 但 literature 为 null`)
      if (i.type === 'song_echo' && i.literature) warn(`[${f}] ${i.id} type=song_echo 却带有 literature`)
      const lit = i.literature
      if (lit?.literaryWorkId) {
        ref(f, i.id, 'literature.literaryWorkId', lit.literaryWorkId, gWork, F('literaryWorks.json'))
        const w = gWork.get(lit.literaryWorkId)
        if (w) {
          if (w.authorZh !== lit.author || w.workTitleZh !== lit.workTitle) warn(`[${f}] ${i.id} 的作者 / 书名与 ${w.id} 档案不一致`)
          if (lit.originalQuote !== null && lit.originalQuote !== w.originalQuoteZh) warn(`[${f}] ${i.id} 的引文与 ${w.id} 档案不一致`)
          if (!i.references.some((r) => w.relatedSongIds.includes(r.songId))) warn(`[${f}] ${i.id} 引用的曲目都不在 ${w.id}.relatedSongIds 中`)
        }
      } else if (lit) warn(`[${f}] ${i.id}.literature 缺少 literaryWorkId`)
    }
  }

  {
    const f = F('motifs.json')
    for (const m of p4.motifs.nodes) enumCheck(f, m.id, 'category', m.category, ['season', 'color', 'object', 'concept', 'emotion'])
    const gGraph = new Map([...gMotif, ...gSong])
    const gKeys = new Set()
    for (const [idx, k] of p4.motifs.links.entries()) {
      for (const end of ['source', 'target']) if (!gGraph.has(k[end])) err(`[${f}] links[${idx}].${end} → "${k[end]}" 既不是意象节点也不是曲目（断链）`)
      const key = [k.source, k.target].sort().join('|')
      if (gKeys.has(key)) warn(`[${f}] 重复连线：${key}`)
      gKeys.add(key)
      const s = gSong.get(k.target) ?? gSong.get(k.source)
      const m = gMotif.get(k.source) ?? gMotif.get(k.target)
      if (s && m && !s.motifIds.includes(m.id)) warn(`[语义] ${f} 连线 ${m.id} → ${s.id}，但该曲 motifIds 不含 ${m.id}`)
    }
    const gLinked = new Set(p4.motifs.links.flatMap((k) => [k.source, k.target]))
    for (const m of p4.motifs.nodes) if (!gLinked.has(m.id)) warn(`[${f}] 意象 ${m.id} 是孤立节点`)
    const gUsed = new Set([...p4.songs, ...p4.works, ...p4.inters].flatMap((x) => x.motifIds ?? []))
    for (const m of p4.motifs.nodes) if (!gUsed.has(m.id)) warn(`[覆盖] Part 4 意象 ${m.id} 未被任何曲目 / 原著 / 互文引用`)
    // 共通意象：与 Part 2 / Part 3 同 id 时中文名应一致
    const p3Motifs = new Map((p3.motifs?.nodes ?? []).map((m) => [m.id, m]))
    for (const m of p4.motifs.nodes) {
      for (const [part, other] of [['Part 2', motifMap.get(m.id)], ['Part 3', p3Motifs.get(m.id)]]) {
        if (other && other.labelZh !== m.labelZh) warn(`[共通意象] ${m.id} 中文名不一致：${part}「${other.labelZh}」/ Part 4「${m.labelZh}」`)
      }
    }
  }

  // 覆盖：每首曲目、每部原著都应能在互文中反查到
  const refd = new Set(p4.inters.flatMap((i) => i.references.map((r) => r.songId)))
  for (const s of p4.songs) if (!refd.has(s.id)) warn(`[覆盖] Part 4 曲目 ${s.id} 未出现在任何互文条目中`)
  const litCovered = new Set(p4.inters.map((i) => i.literature?.literaryWorkId).filter(Boolean))
  for (const w of p4.works) if (!litCovered.has(w.id)) warn(`[覆盖] 原著 ${w.id} 未被任何互文条目引用`)

  // Part 4 画集封面：每曲两档本地 WebP（与 src/data/index.ts 的 gentouCoverSrc 约定一致）
  {
    const coverDir = join(PUBLIC_DIR, 'images', 'arcs', 'gentou', 'covers')
    let ok = 0
    for (const id of gSong.keys()) {
      const missing = ['', '-sm'].filter((sfx) => !existsSync(join(coverDir, `${id}${sfx}.webp`)))
      if (missing.length) warn(`[gentou/covers] ${id} 缺少封面 ${missing.map((s) => `${id}${s}.webp`).join('、')}（将退回程序化构图）`)
      else ok++
    }
    infos.push(`Part 4 画集封面：${ok}/${gSong.size} 首齐全`)
  }

  // Part 4 名画对照（存在时才检查）：每曲恰好一幅、本地 WebP 落地、禁止外链
  const gArts = load('artworks.json', P4_DIR)
  if (gArts) {
    const T = F('artworks.json')
    const seenArt = new Set()
    for (const a of gArts) {
      const s = gSong.get(a.songId)
      if (!s) err(`[${T}] songId ${a.songId} 在 songs.json 中不存在（断链）`)
      else if (s.titleJa !== a.titleJa) err(`[${T}] ${a.songId}.titleJa「${a.titleJa}」与 songs.json「${s.titleJa}」不一致`)
      if (seenArt.has(a.songId)) err(`[${T}] ${a.songId} 重复`)
      seenArt.add(a.songId)
      for (const k of ['artworkTitleZh', 'artworkTitleOriginal', 'artistZh', 'artistOriginal', 'year', 'wikimediaFile', 'curatorialNoteZh'])
        if (typeof a[k] !== 'string' || !a[k].trim()) err(`[${T}] ${a.songId}.${k} 为空`)
      if (!['painting', 'ukiyoe'].includes(a.sourceType)) err(`[${T}] ${a.songId}.sourceType 非法：${a.sourceType}`)
      if (!['Public Domain', 'CC0'].includes(a.license)) err(`[${T}] ${a.songId}.license 须为 Public Domain / CC0，实际 ${a.license}`)
      if (!/^File:/.test(a.wikimediaFile ?? '')) err(`[${T}] ${a.songId}.wikimediaFile 须以 File: 开头`)
      if (a.image === null || a.image === undefined) warn(`[${T}] ${a.songId} 尚无本地图片（运行 npm run fetch:artworks）`)
      else if (!/^images\/arcs\/gentou\/artworks\/song-gentou-\d{2}\.webp$/.test(a.image)) err(`[${T}] ${a.songId}.image 应为 images/arcs/gentou/artworks/<songId>.webp（禁止外链），实际 ${JSON.stringify(a.image)}`)
      else {
        const file = join(PUBLIC_DIR, a.image)
        if (!existsSync(file)) err(`[${T}] ${a.songId}.image → public/${a.image} 文件不存在`)
        else if (statSync(file).size > 400 * 1024) warn(`[${T}] ${a.songId} 名画 ${(statSync(file).size / 1024).toFixed(0)}KB，超过 400KB`)
        if (!(a.imageWidth > 0 && a.imageHeight > 0)) err(`[${T}] ${a.songId} 缺少 imageWidth / imageHeight`)
      }
    }
    for (const id of gSong.keys()) if (!seenArt.has(id)) warn(`[${T}] 曲目 ${id} 尚无名画对照`)
    infos.push(`Part 4 名画对照：${gArts.length} 幅（本地图片 ${gArts.filter((a) => a.image).length}）`)
  }

  // Part 4 策展人导览（存在时才检查）
  const gTourFile = join(P4_DIR, 'tourStops.ts')
  if (existsSync(gTourFile)) {
    const src = readFileSync(gTourFile, 'utf8')
    const gInter = new Map(p4.inters.map((i) => [i.id, i]))
    const blocks = src.split(/\bid:\s*'(tour-[\w-]+)'/).slice(1)
    const T = 'gentou/tourStops.ts'
    if (!blocks.length) err(`[${T}] 未解析到任何导览站`)
    for (let i = 0; i < blocks.length; i += 2) {
      const id = blocks[i]
      const body = blocks[i + 1]
      const field = (key) => body.match(new RegExp(`\\b${key}:\\s*'([^']+)'`))?.[1]
      const songId = field('songId')
      const workId = field('literaryWorkId')
      const intertextId = field('intertextId')
      const also = [...(body.match(/\balsoSongIds:\s*\[([^\]]*)\]/)?.[1] ?? '').matchAll(/'([^']+)'/g)].map((m) => m[1])
      if (!songId) {
        err(`[${T}] ${id} 缺少 songId`)
        continue
      }
      ref(T, id, 'songId', songId, gSong, F('songs.json'))
      for (const s of also) ref(T, id, 'alsoSongIds', s, gSong, F('songs.json'))
      if (workId) ref(T, id, 'literaryWorkId', workId, gWork, F('literaryWorks.json'))
      if (intertextId) ref(T, id, 'intertextId', intertextId, gInter, F('intertextuality.json'))
      const inter = intertextId && gInter.get(intertextId)
      if (inter && !inter.references.some((r) => r.songId === songId || also.includes(r.songId))) warn(`[${T}] ${id}：互文 ${intertextId} 未引用本站曲目`)
      const w = workId && gWork.get(workId)
      if (w && !w.relatedSongIds.some((s) => s === songId || also.includes(s))) warn(`[${T}] ${id}：原著 ${workId} 与本站曲目无关联`)
    }
    infos.push(`Part 4 策展人导览：${blocks.length / 2} 站`)
  }

  const vocalRefs = p4.inters.flatMap((i) => i.references).filter((r) => !(gSong.get(r.songId) ?? songMap.get(r.songId) ?? p3Songs.get(r.songId))?.isInstrumental)
  infos.push(
    `Part 4 人声曲目歌词切片待补录：${vocalRefs.filter((r) => !r.lyricJa).length}/${vocalRefs.length} 处（未逐字核实的拟句已清空）`,
    `Part 4：songs ${p4.songs.length}（${CHAPTERS.map((c) => `${c} ${p4.songs.filter((s) => s.chapter === c).length}`).join(' / ')}）· literaryWorks ${p4.works.length} · intertextuality ${p4.inters.length} · motifs ${p4.motifs.nodes.length} nodes / ${p4.motifs.links.length} links`,
    `Part 4 与 Part 2/3 共享意象：${p4.motifs.nodes.filter((m) => motifMap.has(m.id) || (p3.motifs?.nodes ?? []).some((n) => n.id === m.id)).length} 个`,
  )
}

// ==================== Part 5 · nininshou ====================
const P5_DIR = join(DATA_DIR, '..', 'nininshou')
const p5 = {
  songs: load('songs.json', P5_DIR),
  letters: load('correspondences.json', P5_DIR),
  inters: load('intertextuality.json', P5_DIR),
  motifs: load('motifs.json', P5_DIR),
}
if (Object.values(p5).every(Boolean)) {
  const F = (f) => `nininshou/${f}`
  const nSong = indexById(p5.songs, F('songs.json'))
  const nLetter = indexById(p5.letters, F('correspondences.json'))
  indexById(p5.inters, F('intertextuality.json'))
  const nMotif = indexById(p5.motifs.nodes, F('motifs.json#nodes'))
  // 其他篇章曲目（跨篇章引用的落点）
  const otherSongs = new Map([...songMap, ...(p3.songs ?? []).map((x) => [x.id, x]), ...(p4.songs ?? []).map((x) => [x.id, x])])
  const otherArc = (id) => (songMap.has(id) ? 'amy-elma' : (p3.songs ?? []).some((x) => x.id === id) ? 'plagiarism' : (p4.songs ?? []).some((x) => x.id === id) ? 'gentou' : null)
  for (const id of nSong.keys()) if (otherSongs.has(id)) err(`[${F('songs.json')}] id ${id} 与其他篇章曲目冲突`)

  const ACTS = ['act-1', 'act-2', 'act-3', 'act-4']
  {
    const f = F('songs.json')
    for (const s of p5.songs) {
      if (s.arc !== 'nininshou') err(`[${f}] ${s.id}.arc 应为 "nininshou"`)
      if (s.album !== 'nininshou') err(`[${f}] ${s.id}.album 应为 "nininshou"`)
      enumCheck(f, s.id, 'act', s.act, ACTS)
      enumCheck(f, s.id, 'perspective', s.perspective, ['boy', 'sensei', 'dialogue'])
      if (typeof s.isInstrumental !== 'boolean') err(`[${f}] ${s.id}.isInstrumental 应为布尔值`)
      for (const k of ['titleJa', 'titleZh', 'storySummaryZh', 'actLabelZh']) if (!s[k]) err(`[${f}] ${s.id}.${k} 为空`)
      for (const id of s.motifIds ?? []) ref(f, s.id, 'motifIds', id, nMotif, F('motifs.json'))
      if (!s.correspondenceIds?.length) warn(`[${f}] ${s.id} 未归属任何书简`)
      for (const id of s.correspondenceIds ?? []) {
        ref(f, s.id, 'correspondenceIds', id, nLetter, F('correspondences.json'))
        const l = nLetter.get(id)
        if (l && !l.relatedSongIds.includes(s.id)) err(`[双向] ${s.id}.correspondenceIds 含 ${id}，但该书简 relatedSongIds 未含此曲`)
        if (l && l.act !== s.act) warn(`[${f}] ${s.id}（${s.act}）归属的书简 ${id} 在 ${l.act}`)
      }
      for (const id of s.relatedSongIds ?? []) {
        ref(f, s.id, 'relatedSongIds', id, nSong, f)
        if (id === s.id) err(`[${f}] ${s.id}.relatedSongIds 指向自身`)
      }
    }
    const sorted = [...p5.songs].sort((a, b) => a.trackNumber - b.trackNumber)
    if (sorted.some((s, i) => s.trackNumber !== i + 1)) err(`[${f}] 曲序不连续：${sorted.map((s) => s.trackNumber).join(',')}`)
    const actIdx = sorted.map((s) => ACTS.indexOf(s.act))
    if (actIdx.some((c, i) => i && c < actIdx[i - 1])) err(`[${f}] 幕次与曲序交错`)
  }

  {
    const f = F('correspondences.json')
    const sorted = [...p5.letters].sort((a, b) => a.order - b.order)
    if (sorted.some((l, i) => l.order !== i + 1)) err(`[${f}] order 不连续：${sorted.map((l) => l.order).join(',')}`)
    for (const l of p5.letters) {
      if (l.arc !== 'nininshou') err(`[${f}] ${l.id}.arc 应为 "nininshou"`)
      enumCheck(f, l.id, 'act', l.act, ACTS)
      for (const k of ['envelopeLabel', 'postmarkLabel', 'titleJa', 'titleZh']) if (!l[k]) err(`[${f}] ${l.id}.${k} 为空`)
      if (!l.boySubmission?.summaryZh) err(`[${f}] ${l.id}.boySubmission.summaryZh 为空`)
      if (!l.senseiCorrection?.replySummaryZh) err(`[${f}] ${l.id}.senseiCorrection.replySummaryZh 为空`)
      for (const [n, note] of (l.senseiCorrection?.redPenNotes ?? []).entries())
        if (!note.targetPhrase || !note.commentZh) err(`[${f}] ${l.id}.redPenNotes[${n}] 缺少 targetPhrase / commentZh`)
      for (const id of l.relatedSongIds ?? []) {
        ref(f, l.id, 'relatedSongIds', id, nSong, F('songs.json'))
        const s = nSong.get(id)
        if (s && !s.correspondenceIds.includes(l.id)) err(`[双向] ${l.id}.relatedSongIds 含 ${id}，但该曲 correspondenceIds 未含此书简`)
      }
      for (const id of l.echoEnvelopeIds ?? []) {
        ref(f, l.id, 'echoEnvelopeIds', id, nLetter, f)
        if (id === l.id) err(`[${f}] ${l.id}.echoEnvelopeIds 指向自身`)
        const o = nLetter.get(id)
        if (o && !o.echoEnvelopeIds.includes(l.id)) warn(`[双向] ${l.id}.echoEnvelopeIds 含 ${id}，但 ${id} 未回指`)
      }
      const x = l.crossArcRef
      if (x) {
        const arc = otherArc(x.targetSongId)
        if (!arc) err(`[${f}] ${l.id}.crossArcRef.targetSongId → "${x.targetSongId}" 在 Part 2~4 中都不存在（断链）`)
        else if (arc !== x.targetArc) err(`[${f}] ${l.id}.crossArcRef.targetArc = "${x.targetArc}"，但 ${x.targetSongId} 属于 ${arc}`)
        if (!x.noteZh) err(`[${f}] ${l.id}.crossArcRef.noteZh 为空`)
      }
    }
  }

  {
    const f = F('intertextuality.json')
    for (const i of p5.inters) {
      enumCheck(f, i.id, 'arc', i.arc, ['nininshou', 'cross-arc'])
      enumCheck(f, i.id, 'type', i.type, ['song_echo', 'literature', 'both'])
      let crossRefs = 0
      for (const r of i.references ?? []) {
        if (r.timestampSec !== null && typeof r.timestampSec !== 'number') err(`[${f}] ${i.id} timestampSec 类型错误`)
        const own = nSong.get(r.songId)
        const other = otherSongs.get(r.songId)
        if (own || other) {
          if (!own) crossRefs++
          if ((own ?? other).isInstrumental && r.lyricJa) warn(`[${f}] ${i.id}：纯音乐 ${r.songId} 却带有歌词切片`)
        } else err(`[${f}] ${i.id}.references.songId → "${r.songId}" 在各篇章 songs.json 中都不存在（断链）`)
      }
      if (crossRefs && i.arc !== 'cross-arc') err(`[${f}] ${i.id} 引用了其他篇章曲目，但 arc 不是 "cross-arc"`)
      if (!crossRefs && i.arc === 'cross-arc') warn(`[${f}] ${i.id} arc=cross-arc 却没有引用其他篇章的曲目`)
      for (const id of i.motifIds ?? []) ref(f, i.id, 'motifIds', id, nMotif, F('motifs.json'))
      if ((i.type === 'literature' || i.type === 'both') && !i.literature) err(`[${f}] ${i.id} type=${i.type} 但 literature 为 null`)
      if (i.type === 'song_echo' && i.literature) warn(`[${f}] ${i.id} type=song_echo 却带有 literature`)
    }
  }

  {
    const f = F('motifs.json')
    for (const m of p5.motifs.nodes) enumCheck(f, m.id, 'category', m.category, ['season', 'color', 'object', 'concept', 'emotion'])
    const nGraph = new Map([...nMotif, ...nSong])
    const nKeys = new Set()
    for (const [idx, k] of p5.motifs.links.entries()) {
      for (const end of ['source', 'target']) if (!nGraph.has(k[end])) err(`[${f}] links[${idx}].${end} → "${k[end]}" 既不是意象节点也不是曲目（断链）`)
      const key = [k.source, k.target].sort().join('|')
      if (nKeys.has(key)) warn(`[${f}] 重复连线：${key}`)
      nKeys.add(key)
      const s = nSong.get(k.target) ?? nSong.get(k.source)
      const m = nMotif.get(k.source) ?? nMotif.get(k.target)
      if (s && m && !s.motifIds.includes(m.id)) warn(`[语义] ${f} 连线 ${m.id} → ${s.id}，但该曲 motifIds 不含 ${m.id}`)
    }
    const nUsed = new Set([...p5.songs, ...p5.inters].flatMap((x) => x.motifIds ?? []))
    for (const m of p5.motifs.nodes) if (!nUsed.has(m.id)) warn(`[覆盖] Part 5 意象 ${m.id} 未被任何曲目 / 互文引用`)
  }

  // Part 5 拆信导览（存在时才检查）
  const nTourFile = join(P5_DIR, 'tourStops.ts')
  if (existsSync(nTourFile)) {
    const src = readFileSync(nTourFile, 'utf8')
    const nInter = new Map(p5.inters.map((i) => [i.id, i]))
    const blocks = src.split(/\bid:\s*'(tour-[\w-]+)'/).slice(1)
    const T = 'nininshou/tourStops.ts'
    if (!blocks.length) err(`[${T}] 未解析到任何导览站`)
    for (let i = 0; i < blocks.length; i += 2) {
      const id = blocks[i]
      const body = blocks[i + 1]
      const field = (key) => body.match(new RegExp(`\\b${key}:\\s*'([^']+)'`))?.[1]
      const letterId = field('letterId')
      const songId = field('songId')
      const intertextId = field('intertextId')
      if (!letterId) err(`[${T}] ${id} 缺少 letterId`)
      else ref(T, id, 'letterId', letterId, nLetter, F('correspondences.json'))
      if (songId) {
        ref(T, id, 'songId', songId, nSong, F('songs.json'))
        const l = nLetter.get(letterId)
        if (l && !l.relatedSongIds.includes(songId)) warn(`[${T}] ${id}：曲目 ${songId} 不属于书简 ${letterId}`)
      }
      if (intertextId) ref(T, id, 'intertextId', intertextId, nInter, F('intertextuality.json'))
    }
    infos.push(`Part 5 拆信导览：${blocks.length / 2} 站`)
  }

  const p234 = new Set([...motifMap.keys(), ...(p3.motifs?.nodes ?? []).map((m) => m.id), ...(p4.motifs?.nodes ?? []).map((m) => m.id)])
  infos.push(
    `Part 5：songs ${p5.songs.length}（${ACTS.map((a) => `${a} ${p5.songs.filter((s) => s.act === a).length}`).join(' / ')}）· correspondences ${p5.letters.length} · intertextuality ${p5.inters.length}（跨篇章 ${p5.inters.filter((i) => i.arc === 'cross-arc').length}）· motifs ${p5.motifs.nodes.length} nodes / ${p5.motifs.links.length} links`,
    `Part 5 与 Part 2~4 共享意象：${p5.motifs.nodes.filter((m) => p234.has(m.id)).length} 个 · 跨篇章书简 ${p5.letters.filter((l) => l.crossArcRef).length} 封`,
    `Part 5 诗稿摘录待补录：${p5.letters.filter((l) => !l.boySubmission.excerptJa).length}/${p5.letters.length} 封`,
  )
}

// ==================== Part 1 · natsukusa ====================
const P1_DIR = join(DATA_DIR, '..', 'natsukusa')
const p1 = {
  songs: load('songs.json', P1_DIR),
  scenes: load('scenes.json', P1_DIR),
  inters: load('intertextuality.json', P1_DIR),
  motifs: load('motifs.json', P1_DIR),
}
if (Object.values(p1).every(Boolean)) {
  const F = (f) => `natsukusa/${f}`
  const tSong = indexById(p1.songs, F('songs.json'))
  const tScene = indexById(p1.scenes, F('scenes.json'))
  indexById(p1.inters, F('intertextuality.json'))
  const tMotif = indexById(p1.motifs.nodes, F('motifs.json#nodes'))
  // Part 2~5 曲目（跨篇章引用的落点）及其所属篇章
  const arcOf = new Map()
  for (const [arc, list] of [['amy-elma', songs], ['plagiarism', p3.songs], ['gentou', p4.songs], ['nininshou', p5.songs]])
    for (const x of list ?? []) arcOf.set(x.id, { arc, song: x })
  for (const id of tSong.keys()) if (arcOf.has(id)) err(`[${F('songs.json')}] id ${id} 与其他篇章曲目冲突`)

  const ROLLS = { 'roll-01': 'natsukusa', 'roll-02': 'makeinu' }
  const HEX = /^#[0-9a-fA-F]{6}$/
  {
    const f = F('songs.json')
    for (const s of p1.songs) {
      if (s.arc !== 'natsukusa') err(`[${f}] ${s.id}.arc 应为 "natsukusa"`)
      enumCheck(f, s.id, 'roll', s.roll, Object.keys(ROLLS))
      if (ROLLS[s.roll] && s.album !== ROLLS[s.roll]) err(`[${f}] ${s.id}.album = "${s.album}"，但 ${s.roll} 对应 "${ROLLS[s.roll]}"`)
      if (typeof s.isInstrumental !== 'boolean') err(`[${f}] ${s.id}.isInstrumental 应为布尔值`)
      for (const k of ['titleJa', 'titleZh', 'storySummaryZh', 'frameCode']) if (!s[k]) err(`[${f}] ${s.id}.${k} 为空`)
      if (s.isInstrumental && s.quoteJa) warn(`[${f}] ${s.id}：纯音乐却带有 quoteJa`)
      if (s.quoteJa && !s.quoteZh) warn(`[${f}] ${s.id}：有 quoteJa 但缺 quoteZh`)
      if (!Array.isArray(s.filmTone) || s.filmTone.length !== 2 || !s.filmTone.every((c) => HEX.test(c)))
        err(`[${f}] ${s.id}.filmTone 应为两个 #RRGGBB 色值`)
      for (const id of s.motifIds ?? []) ref(f, s.id, 'motifIds', id, tMotif, F('motifs.json'))
      if (!s.sceneIds?.length) warn(`[${f}] ${s.id} 未归属任何胶片场景`)
      for (const id of s.sceneIds ?? []) {
        ref(f, s.id, 'sceneIds', id, tScene, F('scenes.json'))
        const sc = tScene.get(id)
        if (sc && !sc.relatedSongIds.includes(s.id)) err(`[双向] ${s.id}.sceneIds 含 ${id}，但该场景 relatedSongIds 未含此曲`)
        if (sc && sc.roll !== s.roll) warn(`[${f}] ${s.id}（${s.roll}）归属的场景 ${id} 在 ${sc.roll}`)
      }
      for (const id of s.relatedSongIds ?? []) {
        ref(f, s.id, 'relatedSongIds', id, tSong, f)
        if (id === s.id) err(`[${f}] ${s.id}.relatedSongIds 指向自身`)
      }
    }
    // 两卷各自曲序连续，帧号全卷连续（01A…）且与卷内曲序同向
    for (const roll of Object.keys(ROLLS)) {
      const list = p1.songs.filter((s) => s.roll === roll).sort((a, b) => a.trackNumber - b.trackNumber)
      if (list.some((s, i) => s.trackNumber !== i + 1)) err(`[${f}] ${roll} 曲序不连续：${list.map((s) => s.trackNumber).join(',')}`)
    }
    const byFrame = [...p1.songs].sort((a, b) => a.frameCode.localeCompare(b.frameCode))
    byFrame.forEach((s, i) => {
      const want = `${String(i + 1).padStart(2, '0')}A`
      if (s.frameCode !== want) err(`[${f}] ${s.id}.frameCode = "${s.frameCode}"，按顺序应为 "${want}"`)
    })
    const rollIdx = byFrame.map((s) => Object.keys(ROLLS).indexOf(s.roll))
    if (rollIdx.some((r, i) => i && r < rollIdx[i - 1])) err(`[${f}] 帧号与胶片卷次交错`)
  }

  {
    const f = F('scenes.json')
    const sorted = [...p1.scenes].sort((a, b) => a.order - b.order)
    if (sorted.some((x, i) => x.order !== i + 1)) err(`[${f}] order 不连续：${sorted.map((x) => x.order).join(',')}`)
    for (const sc of p1.scenes) {
      if (sc.arc !== 'natsukusa') err(`[${f}] ${sc.id}.arc 应为 "natsukusa"`)
      enumCheck(f, sc.id, 'roll', sc.roll, Object.keys(ROLLS))
      for (const k of ['timeStampLabel', 'titleJa', 'titleZh', 'summaryZh']) if (!sc[k]) err(`[${f}] ${sc.id}.${k} 为空`)
      if (Boolean(sc.excerptJa) !== Boolean(sc.excerptZh)) warn(`[${f}] ${sc.id}：excerptJa / excerptZh 只填了一边`)
      if (!sc.relatedSongIds?.length) warn(`[${f}] ${sc.id} 没有关联曲目`)
      for (const id of sc.relatedSongIds ?? []) {
        ref(f, sc.id, 'relatedSongIds', id, tSong, F('songs.json'))
        const s = tSong.get(id)
        if (s && !s.sceneIds.includes(sc.id)) err(`[双向] ${sc.id}.relatedSongIds 含 ${id}，但该曲 sceneIds 未含此场景`)
      }
      const x = sc.futureEcho
      if (x) {
        const hit = arcOf.get(x.targetSongId)
        if (!hit) err(`[${f}] ${sc.id}.futureEcho.targetSongId → "${x.targetSongId}" 在 Part 2~5 中都不存在（断链）`)
        else if (hit.arc !== x.targetArc) err(`[${f}] ${sc.id}.futureEcho.targetArc = "${x.targetArc}"，但 ${x.targetSongId} 属于 ${hit.arc}`)
        if (!x.noteZh) err(`[${f}] ${sc.id}.futureEcho.noteZh 为空`)
      }
    }
  }

  {
    const f = F('intertextuality.json')
    for (const i of p1.inters) {
      enumCheck(f, i.id, 'arc', i.arc, ['natsukusa', 'cross-arc'])
      enumCheck(f, i.id, 'type', i.type, ['song_echo', 'literature', 'both'])
      let crossRefs = 0
      for (const r of i.references ?? []) {
        if (r.timestampSec !== null && typeof r.timestampSec !== 'number') err(`[${f}] ${i.id} timestampSec 类型错误`)
        const own = tSong.get(r.songId)
        const other = arcOf.get(r.songId)?.song
        if (own || other) {
          if (!own) crossRefs++
          if ((own ?? other).isInstrumental && r.lyricJa) warn(`[${f}] ${i.id}：纯音乐 ${r.songId} 却带有歌词切片`)
        } else err(`[${f}] ${i.id}.references.songId → "${r.songId}" 在各篇章 songs.json 中都不存在（断链）`)
      }
      if (crossRefs && i.arc !== 'cross-arc') err(`[${f}] ${i.id} 引用了其他篇章曲目，但 arc 不是 "cross-arc"`)
      if (!crossRefs && i.arc === 'cross-arc') warn(`[${f}] ${i.id} arc=cross-arc 却没有引用其他篇章的曲目`)
      for (const id of i.motifIds ?? []) ref(f, i.id, 'motifIds', id, tMotif, F('motifs.json'))
      if ((i.type === 'literature' || i.type === 'both') && !i.literature) err(`[${f}] ${i.id} type=${i.type} 但 literature 为 null`)
      if (i.type === 'song_echo' && i.literature) warn(`[${f}] ${i.id} type=song_echo 却带有 literature`)
    }
  }

  {
    const f = F('motifs.json')
    for (const m of p1.motifs.nodes) enumCheck(f, m.id, 'category', m.category, ['season', 'color', 'object', 'concept', 'emotion'])
    const tGraph = new Map([...tMotif, ...tSong])
    const tKeys = new Set()
    for (const [idx, k] of p1.motifs.links.entries()) {
      for (const end of ['source', 'target']) if (!tGraph.has(k[end])) err(`[${f}] links[${idx}].${end} → "${k[end]}" 既不是意象节点也不是曲目（断链）`)
      const key = [k.source, k.target].sort().join('|')
      if (tKeys.has(key)) warn(`[${f}] 重复连线：${key}`)
      tKeys.add(key)
      const s = tSong.get(k.target) ?? tSong.get(k.source)
      const m = tMotif.get(k.source) ?? tMotif.get(k.target)
      if (s && m && !s.motifIds.includes(m.id)) warn(`[语义] ${f} 连线 ${m.id} → ${s.id}，但该曲 motifIds 不含 ${m.id}`)
    }
    const tUsed = new Set([...p1.songs, ...p1.inters].flatMap((x) => x.motifIds ?? []))
    for (const m of p1.motifs.nodes) if (!tUsed.has(m.id)) warn(`[覆盖] Part 1 意象 ${m.id} 未被任何曲目 / 互文引用`)
  }

  // Part 1 初夏胶片导览（存在时才检查）
  const tTourFile = join(P1_DIR, 'tourStops.ts')
  if (existsSync(tTourFile)) {
    const src = readFileSync(tTourFile, 'utf8')
    const tInter = new Map(p1.inters.map((i) => [i.id, i]))
    const blocks = src.split(/\bid:\s*'(tour-[\w-]+)'/).slice(1)
    const T = 'natsukusa/tourStops.ts'
    if (!blocks.length) err(`[${T}] 未解析到任何导览站`)
    for (let i = 0; i < blocks.length; i += 2) {
      const id = blocks[i]
      const body = blocks[i + 1]
      const field = (key) => body.match(new RegExp(`\\b${key}:\\s*'([^']+)'`))?.[1]
      const songId = field('songId')
      const sceneId = field('sceneId')
      const intertextId = field('intertextId')
      if (!songId) err(`[${T}] ${id} 缺少 songId`)
      else ref(T, id, 'songId', songId, tSong, F('songs.json'))
      if (!sceneId) err(`[${T}] ${id} 缺少 sceneId`)
      else {
        ref(T, id, 'sceneId', sceneId, tScene, F('scenes.json'))
        const sc = tScene.get(sceneId)
        if (sc && songId && !sc.relatedSongIds.includes(songId)) warn(`[${T}] ${id}：曲目 ${songId} 不属于场景 ${sceneId}`)
      }
      if (intertextId) {
        ref(T, id, 'intertextId', intertextId, tInter, F('intertextuality.json'))
        const it = tInter.get(intertextId)
        if (it && songId && !it.references.some((r) => r.songId === songId)) warn(`[${T}] ${id}：考据 ${intertextId} 未引用曲目 ${songId}`)
      }
    }
    infos.push(`Part 1 初夏胶片导览：${blocks.length / 2} 站`)
  }

  const p2345 = new Set(
    [motifs, p3.motifs, p4.motifs, p5.motifs].flatMap((g) => (g?.nodes ?? []).map((m) => m.id)),
  )
  const vocal = p1.songs.filter((s) => !s.isInstrumental)
  infos.push(
    `Part 1：songs ${p1.songs.length}（${Object.keys(ROLLS).map((r) => `${r} ${p1.songs.filter((s) => s.roll === r).length}`).join(' / ')}）· scenes ${p1.scenes.length} · intertextuality ${p1.inters.length}（跨篇章 ${p1.inters.filter((i) => i.arc === 'cross-arc').length}）· motifs ${p1.motifs.nodes.length} nodes / ${p1.motifs.links.length} links`,
    `Part 1 与 Part 2~5 共享意象：${p1.motifs.nodes.filter((m) => p2345.has(m.id)).length} 个 · 伏笔回声场景 ${p1.scenes.filter((s) => s.futureEcho).length} 个`,
    `Part 1 人声曲目歌词切片待补录：${vocal.filter((s) => !s.quoteJa).length}/${vocal.length} 首`,
  )
}

// ==================== Part 6 · extras ====================
const P6_DIR = join(DATA_DIR, '..', 'extras')
const p6 = {
  songs: load('songs.json', P6_DIR),
  inters: load('intertextuality.json', P6_DIR),
  motifs: load('motifs.json', P6_DIR),
}
if (Object.values(p6).every(Boolean)) {
  const F = (f) => `extras/${f}`
  const xSong = indexById(p6.songs, F('songs.json'))
  indexById(p6.inters, F('intertextuality.json'))
  const xMotif = indexById(p6.motifs.nodes, F('motifs.json#nodes'))
  // Part 1~5 曲目（跨篇章引用的落点）
  const arcOf = new Map()
  for (const [arc, list] of [['natsukusa', p1.songs], ['amy-elma', songs], ['plagiarism', p3.songs], ['gentou', p4.songs], ['nininshou', p5.songs]])
    for (const x of list ?? []) arcOf.set(x.id, { arc, song: x })
  for (const id of xSong.keys()) if (arcOf.has(id)) err(`[${F('songs.json')}] id ${id} 与其他篇章曲目冲突`)

  const CATEGORIES = ['tribute_cover', 'anime_tiein', 'drama_movie', 'standalone']
  const HEX = /^#[0-9a-fA-F]{6}$/
  const DATE = /^\d{4}-\d{2}-\d{2}$/
  {
    const f = F('songs.json')
    for (const s of p6.songs) {
      if (s.arc !== 'extras') err(`[${f}] ${s.id}.arc 应为 "extras"`)
      if (s.album !== 'extras') err(`[${f}] ${s.id}.album 应为 "extras"`)
      enumCheck(f, s.id, 'category', s.category, CATEGORIES)
      if (typeof s.isInstrumental !== 'boolean') err(`[${f}] ${s.id}.isInstrumental 应为布尔值`)
      for (const k of ['titleJa', 'titleZh', 'storySummaryZh', 'categoryLabelZh', 'linerNoteZh']) if (!s[k]) err(`[${f}] ${s.id}.${k} 为空`)
      if (!DATE.test(s.releaseDate ?? '') || Number.isNaN(Date.parse(s.releaseDate))) err(`[${f}] ${s.id}.releaseDate 应为 YYYY-MM-DD`)
      else if (Number(s.releaseDate.slice(0, 4)) !== s.year) err(`[${f}] ${s.id}.year = ${s.year}，与 releaseDate ${s.releaseDate} 不符`)
      // 独立新单没有联动出处，tieIn 可为 null；其余分类必须有出处卡片
      const t = s.tieIn
      if (!t && s.category !== 'standalone') err(`[${f}] ${s.id}.tieIn 缺失`)
      else for (const k of ['workTitleJa', 'workTitleZh', 'roleZh', 'connectionZh']) if (!t[k]) err(`[${f}] ${s.id}.tieIn.${k} 为空`)
      if (!Array.isArray(s.sleevePalette) || s.sleevePalette.length !== 3 || !s.sleevePalette.every((c) => HEX.test(c)))
        err(`[${f}] ${s.id}.sleevePalette 应为三个 #RRGGBB 色值`)
      if (s.isInstrumental && s.quoteJa) warn(`[${f}] ${s.id}：纯音乐却带有 quoteJa`)
      if (Boolean(s.quoteJa) !== Boolean(s.quoteZh)) warn(`[${f}] ${s.id}：quoteJa / quoteZh 只填了一边`)
      for (const id of s.motifIds ?? []) ref(f, s.id, 'motifIds', id, xMotif, F('motifs.json'))
      for (const id of s.relatedSongIds ?? []) {
        ref(f, s.id, 'relatedSongIds', id, xSong, f)
        if (id === s.id) err(`[${f}] ${s.id}.relatedSongIds 指向自身`)
        const o = xSong.get(id)
        if (o && !o.relatedSongIds.includes(s.id)) warn(`[双向] ${s.id}.relatedSongIds 含 ${id}，但 ${id} 未回指`)
      }
    }
    // 曲序连续，且与发行日期同序
    const byTrack = [...p6.songs].sort((a, b) => a.trackNumber - b.trackNumber)
    if (byTrack.some((s, i) => s.trackNumber !== i + 1)) err(`[${f}] 曲序不连续：${byTrack.map((s) => s.trackNumber).join(',')}`)
    if (byTrack.some((s, i) => i && s.releaseDate < byTrack[i - 1].releaseDate)) err(`[${f}] trackNumber 与 releaseDate 顺序不一致`)
  }

  {
    const f = F('intertextuality.json')
    for (const i of p6.inters) {
      enumCheck(f, i.id, 'arc', i.arc, ['extras', 'cross-arc'])
      enumCheck(f, i.id, 'type', i.type, ['song_echo', 'literature', 'both', 'tie_in', 'tribute', 'cross_arc'])
      let crossRefs = 0
      for (const r of i.references ?? []) {
        if (r.timestampSec !== null && typeof r.timestampSec !== 'number') err(`[${f}] ${i.id} timestampSec 类型错误`)
        const own = xSong.get(r.songId)
        const other = arcOf.get(r.songId)?.song
        if (own || other) {
          if (!own) crossRefs++
          if ((own ?? other).isInstrumental && r.lyricJa) warn(`[${f}] ${i.id}：纯音乐 ${r.songId} 却带有歌词切片`)
        } else err(`[${f}] ${i.id}.references.songId → "${r.songId}" 在各篇章 songs.json 中都不存在（断链）`)
      }
      if (crossRefs && i.arc !== 'cross-arc') err(`[${f}] ${i.id} 引用了其他篇章曲目，但 arc 不是 "cross-arc"`)
      if (!crossRefs && i.arc === 'cross-arc') warn(`[${f}] ${i.id} arc=cross-arc 却没有引用其他篇章的曲目`)
      if ((i.type === 'cross_arc') !== (i.arc === 'cross-arc')) warn(`[${f}] ${i.id}：type=${i.type} 与 arc=${i.arc} 不匹配`)
      for (const id of i.motifIds ?? []) ref(f, i.id, 'motifIds', id, xMotif, F('motifs.json'))
      if ((i.type === 'literature' || i.type === 'both') && !i.literature) err(`[${f}] ${i.id} type=${i.type} 但 literature 为 null`)
      if (i.type === 'tribute') {
        for (const r of i.references ?? []) {
          const s = xSong.get(r.songId)
          if (s && s.category !== 'tribute_cover') warn(`[${f}] ${i.id} type=tribute，但 ${s.id} 的 category 为 ${s.category}`)
        }
      }
    }
  }

  {
    const f = F('motifs.json')
    for (const m of p6.motifs.nodes) enumCheck(f, m.id, 'category', m.category, ['season', 'color', 'object', 'concept', 'emotion'])
    const xGraph = new Map([...xMotif, ...xSong])
    const xKeys = new Set()
    for (const [idx, k] of p6.motifs.links.entries()) {
      for (const end of ['source', 'target']) if (!xGraph.has(k[end])) err(`[${f}] links[${idx}].${end} → "${k[end]}" 既不是意象节点也不是曲目（断链）`)
      const key = [k.source, k.target].sort().join('|')
      if (xKeys.has(key)) warn(`[${f}] 重复连线：${key}`)
      xKeys.add(key)
      const s = xSong.get(k.target) ?? xSong.get(k.source)
      const m = xMotif.get(k.source) ?? xMotif.get(k.target)
      if (s && m && !s.motifIds.includes(m.id)) warn(`[语义] ${f} 连线 ${m.id} → ${s.id}，但该曲 motifIds 不含 ${m.id}`)
    }
    const xUsed = new Set([...p6.songs, ...p6.inters].flatMap((x) => x.motifIds ?? []))
    for (const m of p6.motifs.nodes) if (!xUsed.has(m.id)) warn(`[覆盖] Part 6 意象 ${m.id} 未被任何曲目 / 互文引用`)
  }

  // Part 6 拾遗导览（存在时才检查）
  const xTourFile = join(P6_DIR, 'tourStops.ts')
  if (existsSync(xTourFile)) {
    const src = readFileSync(xTourFile, 'utf8')
    const xInter = new Map(p6.inters.map((i) => [i.id, i]))
    const blocks = src.split(/\bid:\s*'(tour-[\w-]+)'/).slice(1)
    const T = 'extras/tourStops.ts'
    if (!blocks.length) err(`[${T}] 未解析到任何导览站`)
    const seen = new Set()
    for (let i = 0; i < blocks.length; i += 2) {
      const id = blocks[i]
      const body = blocks[i + 1]
      const field = (key) => body.match(new RegExp(`\\b${key}:\\s*'([^']+)'`))?.[1]
      const songId = field('songId')
      const intertextId = field('intertextId')
      if (!songId) err(`[${T}] ${id} 缺少 songId`)
      else {
        ref(T, id, 'songId', songId, xSong, F('songs.json'))
        if (seen.has(songId)) warn(`[${T}] ${id}：曲目 ${songId} 在导览中重复出现`)
        seen.add(songId)
      }
      if (intertextId) {
        ref(T, id, 'intertextId', intertextId, xInter, F('intertextuality.json'))
        const it = xInter.get(intertextId)
        if (it && songId && !it.references.some((r) => r.songId === songId)) warn(`[${T}] ${id}：考据 ${intertextId} 未引用曲目 ${songId}`)
      }
    }
    infos.push(`Part 6 拾遗导览：${blocks.length / 2} 站`)
  }

  const p12345 = new Set([p1.motifs, motifs, p3.motifs, p4.motifs, p5.motifs].flatMap((g) => (g?.nodes ?? []).map((m) => m.id)))
  const vocal = p6.songs.filter((s) => !s.isInstrumental)
  infos.push(
    `Part 6：songs ${p6.songs.length}（${CATEGORIES.map((c) => `${c} ${p6.songs.filter((s) => s.category === c).length}`).join(' / ')}）· intertextuality ${p6.inters.length}（跨篇章 ${p6.inters.filter((i) => i.arc === 'cross-arc').length}）· motifs ${p6.motifs.nodes.length} nodes / ${p6.motifs.links.length} links`,
    `Part 6 与 Part 1~5 共享意象：${p6.motifs.nodes.filter((m) => p12345.has(m.id)).length} 个`,
    `Part 6 人声曲目歌词切片待补录：${vocal.filter((s) => !s.quoteJa).length}/${vocal.length} 首`,
  )
}

report()
process.exit(errors.length ? 1 : 0)

function report() {
  const stat = songs
    ? `songs ${songs.length} · locations ${locations?.length} · letters ${letters?.length} · intertextuality ${inters?.length} · motifs ${motifs?.nodes?.length} nodes / ${motifs?.links?.length} links`
    : ''
  console.log(`\n📦 数据体检  Part 2：${stat}\n`)
  console.log(`❌ Errors (${errors.length})`)
  errors.forEach((e) => console.log('  - ' + e))
  console.log(`\n⚠️  Warnings (${warnings.length})`)
  warnings.forEach((w) => console.log('  - ' + w))
  if (infos.length) {
    console.log(`\nℹ️  Info`)
    infos.forEach((i) => console.log('  - ' + i))
  }
  console.log(errors.length ? '\n结果：未通过' : '\n结果：通过（无断链）')
}
