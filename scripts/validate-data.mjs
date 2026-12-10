#!/usr/bin/env node
// 数据体检脚本：检查 src/data/arcs/amy-elma 下 5 个 JSON 的语法、ID 唯一性、跨文件引用与双向一致性。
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

function load(name) {
  try {
    return JSON.parse(readFileSync(join(DATA_DIR, name), 'utf8'))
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
    if (song && !song.locationIds.includes(locationId)) warn(`[${F}] ${id}：地点 ${locationId} 不是曲目 ${songId} 的取景地`)
    if (inter && !inter.references.some((r) => r.songId === songId)) warn(`[${F}] ${id}：互文 ${intertextId} 未引用曲目 ${songId}`)
  }
  infos.push(`导览脚本：${blocks.length / 2} 站`)
}

// ---------- 覆盖率 ----------
const usedMotifs = new Set([...songs.flatMap((s) => s.motifIds), ...inters.flatMap((i) => i.motifIds)])
for (const m of motifs.nodes) if (!usedMotifs.has(m.id)) warn(`[覆盖] 意象 ${m.id} 未被任何曲目/互文引用`)
const usedLocs = new Set([...songs.flatMap((s) => s.locationIds), ...letters.map((l) => l.locationId).filter(Boolean)])
for (const l of locations) if (!usedLocs.has(l.id)) warn(`[覆盖] 地点 ${l.id} 未被任何曲目/书信引用`)

report()
process.exit(errors.length ? 1 : 0)

function report() {
  const stat = songs
    ? `songs ${songs.length} · locations ${locations?.length} · letters ${letters?.length} · intertextuality ${inters?.length} · motifs ${motifs?.nodes?.length} nodes / ${motifs?.links?.length} links`
    : ''
  console.log(`\n📦 数据体检  ${stat}\n`)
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
