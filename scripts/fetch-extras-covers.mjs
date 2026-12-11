#!/usr/bin/env node
// Part 6 · 拾遗馆 官方封面抓取脚本：iTunes Search API（日区）→ 600×600 WebP（质量 82）→ public/images/extras/<songId>.webp
// 网站只读本地文件，不外链 Apple CDN；缺图的曲目在前端自动回退到 sleevePalette 几何封套。
//
// 检索顺序（每首，命中即停）：
//   1. 「ヨルシカ <曲名>」          —— 原创联动单曲的常规写法
//   2. 「Yorushika <曲名>」
//   3. 「<曲名>」单独检索            —— 致敬 / 翻唱企划曲在 iTunes 上可能不带乐队名
//   4. 「<企划名> ヨルシカ」/「<企划名>」 —— 用 tieIn.workTitleJa 找到致敬合辑里的那一轨
// 结果校验：曲名须与 titleJa 归一化后一致（或互相包含），且歌手为ヨルシカ / Yorushika；
// 第 4 步允许歌手不符，但专辑名须包含企划名（致敬合辑的官方封面）。不满足一律视为未匹配，绝不张冠李戴。
//
// 用法：
//   node scripts/fetch-extras-covers.mjs              # 只抓缺图的曲目
//   node scripts/fetch-extras-covers.mjs --force      # 全部重新抓取
//   node scripts/fetch-extras-covers.mjs --only=song-extra-01,song-extra-05
//   node scripts/fetch-extras-covers.mjs --dry        # 只检索、打印匹配结果，不下载
//
// 编码：优先 sharp（若已安装），否则本机 ffmpeg（需带 libwebp）。
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SONGS_FILE = join(ROOT, 'src', 'data', 'arcs', 'extras', 'songs.json')
const OUT_DIR = join(ROOT, 'public', 'images', 'extras')
const TMP_DIR = join(ROOT, 'node_modules', '.cache', 'extras-covers')
const API = 'https://itunes.apple.com/search'
const SIZE = 600
const QUALITY = 82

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
    .replace(/[\s'"’`!！?？.,，。、・·\-_—~〜()（）[\]【】「」『』]/g, '')
const isYorushika = (artist = '') => /ヨルシカ|yorushika/i.test(artist)
const titleMatches = (track, title) => {
  const a = norm(track)
  const b = norm(title)
  return !!a && !!b && (a === b || a.includes(b) || b.includes(a))
}

// ---------------------------------------------------------------- 检索
async function search(term) {
  const url = `${API}?term=${encodeURIComponent(term)}&country=jp&entity=song&limit=25&lang=ja_jp`
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(url)
    if (res.ok) return (await res.json()).results ?? []
    // 403 / 429：iTunes 限流，退避后重试
    if (res.status === 403 || res.status === 429) {
      await sleep(4000 * attempt)
      continue
    }
    throw new Error(`HTTP ${res.status}`)
  }
  throw new Error('iTunes 限流，多次重试仍失败')
}

/** 依次尝试各检索词，返回第一个通过校验的结果 */
async function resolve(song) {
  const project = song.tieIn?.workTitleJa
  const steps = [
    { term: `ヨルシカ ${song.titleJa}`, needArtist: true },
    { term: `Yorushika ${song.titleJa}`, needArtist: true },
    { term: song.titleJa, needArtist: true },
    ...(project
      ? [
          { term: `${project} ヨルシカ`, needArtist: false, project },
          { term: project, needArtist: false, project },
        ]
      : []),
  ]
  const tried = []
  for (const step of steps) {
    tried.push(step.term)
    let results
    try {
      results = await search(step.term)
    } catch (e) {
      return { ok: false, why: `检索「${step.term}」失败：${e.message}`, tried }
    }
    await sleep(600)
    const hits = results.filter((r) => r.artworkUrl100 && titleMatches(r.trackName, song.titleJa))
    const best =
      hits.find((r) => isYorushika(r.artistName)) ??
      (!step.needArtist && step.project ? hits.find((r) => titleMatches(r.collectionName, step.project) || norm(r.collectionName).includes(norm(step.project).slice(0, 8))) : undefined)
    if (best)
      return {
        ok: true,
        term: step.term,
        track: best.trackName,
        artist: best.artistName,
        collection: best.collectionName,
        artwork: best.artworkUrl100.replace(/\/\d+x\d+bb\./, `/${SIZE}x${SIZE}bb.`),
      }
  }
  return { ok: false, why: '各检索词均无曲名 + 歌手 / 企划名同时吻合的结果', tried }
}

// ---------------------------------------------------------------- 编码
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
    [
      '-y',
      '-loglevel',
      'error',
      '-i',
      src,
      '-vf',
      `scale=${SIZE}:${SIZE}:force_original_aspect_ratio=increase,crop=${SIZE}:${SIZE}`,
      '-frames:v',
      '1',
      '-c:v',
      'libwebp',
      '-quality',
      String(QUALITY),
      '-compression_level',
      '6',
      out,
    ],
    { stdio: 'pipe' },
  )
}

// ---------------------------------------------------------------- 主流程
const songs = JSON.parse(readFileSync(SONGS_FILE, 'utf8')).filter((s) => !ONLY || ONLY.includes(s.id))
if (!DRY && !sharp && !hasFfmpeg()) {
  console.error('❌ 需要 sharp（npm i -D sharp）或带 libwebp 的 ffmpeg 才能编码 WebP')
  process.exit(1)
}
mkdirSync(OUT_DIR, { recursive: true })
mkdirSync(TMP_DIR, { recursive: true })
console.log(`\n🎵 Part 6 官方封面抓取：${songs.length} 首 · iTunes 日区 · 编码器 ${sharp ? 'sharp' : 'ffmpeg'}${DRY ? ' · 仅检索' : ''}\n`)

const report = []
for (const song of songs) {
  const out = join(OUT_DIR, `${song.id}.webp`)
  const label = `${song.id}《${song.titleJa}》`
  if (!FORCE && !DRY && existsSync(out)) {
    report.push({ id: song.id, status: 'skip' })
    console.log(`⏭  ${label} 已存在，跳过（--force 重新抓取）`)
    continue
  }
  const hit = await resolve(song)
  if (!hit.ok) {
    report.push({ id: song.id, status: 'miss' })
    console.log(`❔ ${label} 未匹配：${hit.why}\n     已尝试：${hit.tried.join(' / ')}`)
    continue
  }
  const info = `「${hit.track}」— ${hit.artist}（${hit.collection}）· 检索词「${hit.term}」`
  if (DRY) {
    report.push({ id: song.id, status: 'ok' })
    console.log(`🔎 ${label} → ${info}\n     ${hit.artwork}`)
    continue
  }
  try {
    const res = await fetch(hit.artwork)
    if (!res.ok) throw new Error(`下载 HTTP ${res.status}`)
    const tmp = join(TMP_DIR, `${song.id}.jpg`)
    writeFileSync(tmp, Buffer.from(await res.arrayBuffer()))
    await encodeWebp(tmp, out)
    unlinkSync(tmp)
    report.push({ id: song.id, status: 'ok' })
    console.log(`✅ ${label} → ${info} · ${(statSync(out).size / 1024).toFixed(0)} KB`)
  } catch (e) {
    report.push({ id: song.id, status: 'error' })
    console.log(`❌ ${label} 下载 / 编码失败：${e.message}`)
  }
}

const count = (s) => report.filter((r) => r.status === s).length
console.log(`\n结果：成功 ${count('ok')} · 跳过 ${count('skip')} · 未匹配 ${count('miss')} · 失败 ${count('error')}`)
const missing = report.filter((r) => r.status === 'miss' || r.status === 'error').map((r) => r.id)
if (missing.length) console.log(`需要手动补图（放到 public/images/extras/<songId>.webp，600×600）：${missing.join(', ')}`)
