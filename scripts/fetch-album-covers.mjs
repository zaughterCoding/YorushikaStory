#!/usr/bin/env node
// Home 总大厅「陈列橱窗」用的 8 张官方专辑 / EP 封面：iTunes Search API（日区，entity=album）
// → 600×600 WebP（质量 82）→ public/images/covers/<file>.webp
// 网站只读本地文件，不外链 Apple CDN；缺图时橱窗自动回退到篇章配色的印刷风占位封套。
//
// 检索：先 entity=album，未命中再 entity=song 取所属专辑。
// 校验：歌手须为ヨルシカ / Yorushika，收录曲数 ≥ 4（排除同名单曲），专辑名归一化后须等于日文名或英文别名
// （去掉「 - EP」「 - Single」后缀）；完全一致的优先，其次包含关系。不满足一律视为未匹配，绝不张冠李戴。
//
// 用法：
//   node scripts/fetch-album-covers.mjs              # 只抓缺图的专辑
//   node scripts/fetch-album-covers.mjs --force      # 全部重新抓取
//   node scripts/fetch-album-covers.mjs --only=natsukusa,gentou
//   node scripts/fetch-album-covers.mjs --dry        # 只检索、打印匹配结果，不下载
//
// 编码：优先 sharp（若已安装），否则本机 ffmpeg（需带 libwebp）。
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const OUT_DIR = join(ROOT, 'public', 'images', 'covers')
const TMP_DIR = join(ROOT, 'node_modules', '.cache', 'album-covers')
const API = 'https://itunes.apple.com/search'
const SIZE = 600
const QUALITY = 82

/** 文件名 → 专辑名（与 src/config/arcs.ts 的 albums 对齐）；alias 为 iTunes 日区 entity=album 返回的英文本地化名 */
const ALBUMS = [
  { file: 'natsukusa', title: '夏草が邪魔をする' },
  { file: 'makeinu', title: '負け犬にアンコールはいらない' },
  { file: 'dakaboku', title: 'だから僕は音楽を辞めた' },
  { file: 'elma', title: 'エルマ', alias: 'Elma' },
  { file: 'tousaku', title: '盗作', alias: 'Plagiarism' },
  { file: 'sousaku', title: '創作', alias: 'Creation' },
  { file: 'gentou', title: '幻燈', alias: 'Magic Lantern' },
  { file: 'nininshou', title: '二人称', alias: 'second person' },
]

const args = process.argv.slice(2)
const FORCE = args.includes('--force')
const DRY = args.includes('--dry')
const ONLY = args
  .find((a) => a.startsWith('--only='))
  ?.slice(7)
  .split(',')
  .filter(Boolean)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const norm = (s = '') =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\s+-\s+(ep|single)$/i, '')
    .replace(/[\s'"’`!！?？.,，。、・·\-_—~〜()（）[\]【】「」『』]/g, '')
const isYorushika = (artist = '') => /ヨルシカ|yorushika/i.test(artist)

async function search(term, entity) {
  const url = `${API}?term=${encodeURIComponent(term)}&country=jp&entity=${entity}&limit=50&lang=ja_jp`
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(url)
    if (res.ok) return (await res.json()).results ?? []
    if (res.status === 403 || res.status === 429) {
      await sleep(4000 * attempt)
      continue
    }
    throw new Error(`HTTP ${res.status}`)
  }
  throw new Error('iTunes 限流，多次重试仍失败')
}

async function resolve(album) {
  const wants = [album.title, album.alias].filter(Boolean).map(norm)
  const tried = []
  for (const [term, entity] of [
    [`ヨルシカ ${album.title}`, 'album'],
    [`Yorushika ${album.title}`, 'album'],
    [`ヨルシカ ${album.title}`, 'song'],
  ]) {
    tried.push(`${term}（${entity}）`)
    let results
    try {
      results = await search(term, entity)
    } catch (e) {
      return { ok: false, why: `检索失败：${e.message}`, tried }
    }
    await sleep(600)
    const mine = results.filter((r) => r.artworkUrl100 && isYorushika(r.artistName) && (r.trackCount ?? 0) >= 4)
    const best =
      mine.find((r) => wants.includes(norm(r.collectionName))) ??
      mine.find((r) => wants.some((w) => norm(r.collectionName).includes(w)) && !/single/i.test(r.collectionName))
    if (best)
      return {
        ok: true,
        via: tried.at(-1),
        collection: best.collectionName,
        tracks: best.trackCount,
        year: best.releaseDate?.slice(0, 4),
        artwork: best.artworkUrl100.replace(/\/\d+x\d+bb\./, `/${SIZE}x${SIZE}bb.`),
      }
  }
  return { ok: false, why: '没有歌手与专辑名同时吻合的结果', tried }
}

let sharp = null
try {
  sharp = (await import('sharp')).default
} catch {
  /* 未安装 sharp，走 ffmpeg */
}
const hasFfmpeg = () => {
  try {
    return execFileSync('ffmpeg', ['-hide_banner', '-encoders'], { stdio: 'pipe' }).toString().includes('libwebp')
  } catch {
    return false
  }
}

async function encodeWebp(src, out) {
  if (sharp) {
    await sharp(src).resize(SIZE, SIZE, { fit: 'cover' }).webp({ quality: QUALITY }).toFile(out)
    return
  }
  execFileSync(
    'ffmpeg',
    ['-y', '-loglevel', 'error', '-i', src, '-vf', `scale=${SIZE}:${SIZE}:force_original_aspect_ratio=increase,crop=${SIZE}:${SIZE}`, '-frames:v', '1', '-c:v', 'libwebp', '-quality', String(QUALITY), '-compression_level', '6', out],
    { stdio: 'pipe' },
  )
}

const albums = ALBUMS.filter((a) => !ONLY || ONLY.includes(a.file))
if (!DRY && !sharp && !hasFfmpeg()) {
  console.error('❌ 需要 sharp（npm i -D sharp）或带 libwebp 的 ffmpeg 才能编码 WebP')
  process.exit(1)
}
mkdirSync(OUT_DIR, { recursive: true })
mkdirSync(TMP_DIR, { recursive: true })
console.log(`\n💿 Home 橱窗专辑封面抓取：${albums.length} 张 · iTunes 日区 · 编码器 ${sharp ? 'sharp' : 'ffmpeg'}${DRY ? ' · 仅检索' : ''}\n`)

const report = []
for (const album of albums) {
  const out = join(OUT_DIR, `${album.file}.webp`)
  const label = `${album.file}.webp『${album.title}』`
  if (!FORCE && !DRY && existsSync(out)) {
    report.push({ file: album.file, status: 'skip' })
    console.log(`⏭  ${label} 已存在，跳过（--force 重新抓取）`)
    continue
  }
  const hit = await resolve(album)
  if (!hit.ok) {
    report.push({ file: album.file, status: 'miss' })
    console.log(`❔ ${label} 未匹配：${hit.why}\n     已尝试：${hit.tried.join(' / ')}`)
    continue
  }
  const info = `「${hit.collection}」(${hit.year} · ${hit.tracks} 曲) · ${hit.via}`
  if (DRY) {
    report.push({ file: album.file, status: 'ok' })
    console.log(`🔎 ${label} → ${info}\n     ${hit.artwork}`)
    continue
  }
  try {
    const res = await fetch(hit.artwork)
    if (!res.ok) throw new Error(`下载 HTTP ${res.status}`)
    const tmp = join(TMP_DIR, `${album.file}.jpg`)
    writeFileSync(tmp, Buffer.from(await res.arrayBuffer()))
    await encodeWebp(tmp, out)
    unlinkSync(tmp)
    report.push({ file: album.file, status: 'ok' })
    console.log(`✅ ${label} → ${info} · ${(statSync(out).size / 1024).toFixed(0)} KB`)
  } catch (e) {
    report.push({ file: album.file, status: 'error' })
    console.log(`❌ ${label} 下载 / 编码失败：${e.message}`)
  }
}

const count = (s) => report.filter((r) => r.status === s).length
console.log(`\n结果：成功 ${count('ok')} · 跳过 ${count('skip')} · 未匹配 ${count('miss')} · 失败 ${count('error')}`)
const missing = report.filter((r) => r.status === 'miss' || r.status === 'error').map((r) => `${r.file}.webp`)
if (missing.length) console.log(`需要手动补图（放到 public/images/covers/，600×600）：${missing.join(', ')}`)
