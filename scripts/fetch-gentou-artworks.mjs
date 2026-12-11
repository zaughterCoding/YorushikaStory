#!/usr/bin/env node
// Part 4 · 幻燈画廊 名画对照抓取脚本：Wikimedia Commons → 本地 WebP → 回写 artworks.json 的 image 字段。
// 网站只读 public/images/arcs/gentou/artworks/ 下的本地文件，不外链 Wikimedia（国内网络可直接访问）。
//
// 解析顺序（每幅画）：
//   1. 用 artworks.json 的 wikimediaFile 调 action=query&prop=imageinfo；
//   2. 若返回 missing，则用 fallbackQuery 调 action=query&list=search&srnamespace=6，取首条结果；
//      首条的作者须与 artistOriginal 的姓氏吻合，否则视为失败（避免同名画作张冠李戴）。
//
// 用法：
//   node scripts/fetch-gentou-artworks.mjs            # 抓取缺图条目（已有且文件存在的跳过）
//   node scripts/fetch-gentou-artworks.mjs --force    # 全部重新抓取
//   node scripts/fetch-gentou-artworks.mjs --only=song-gentou-01,song-gentou-25
//
// 编码：优先 sharp（若已安装），否则本机 ffmpeg（需带 libwebp）。
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DATA_FILE = join(ROOT, 'src', 'data', 'arcs', 'gentou', 'artworks.json')
const PUBLIC_SUBDIR = 'images/arcs/gentou/artworks'
const OUT_DIR = join(ROOT, 'public', ...PUBLIC_SUBDIR.split('/'))
const TMP_DIR = join(ROOT, 'node_modules', '.cache', 'gentou-artworks')
const API = 'https://commons.wikimedia.org/w/api.php'
const UA = 'YorushikaArchive-ArtworkFetcher/1.0 (https://github.com/zaughterCoding/YorushikaArchive)'

/** 长边上限与单张体积目标：聚焦大画框 ~640px 宽，按 2x 屏取 1400 */
const MAX_EDGE = 1400
const MAX_BYTES = 320 * 1024
const THUMB_WIDTH = 1600

const args = process.argv.slice(2)
const FORCE = args.includes('--force')
const ONLY = args
  .find((a) => a.startsWith('--only='))
  ?.slice(7)
  .split(',')
  .filter(Boolean)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function api(params) {
  const url = new URL(API)
  for (const [k, v] of Object.entries({ format: 'json', formatversion: '2', ...params })) url.searchParams.set(k, v)
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    const text = await res.text()
    if (res.ok && text.startsWith('{')) return JSON.parse(text)
    if (attempt >= 5) throw new Error(`API ${res.status}: ${text.slice(0, 80)}`)
    // Commons 对突发请求返回 429，按 Retry-After 或指数退避
    const wait = Number(res.headers.get('retry-after')) * 1000 || 5000 * 2 ** attempt
    console.log(`   … API 限流，等待 ${Math.round(wait / 1000)}s`)
    await sleep(wait)
  }
}

const IMAGEINFO = {
  prop: 'imageinfo',
  iiprop: 'url|size|mime|extmetadata',
  iiurlwidth: String(THUMB_WIDTH),
  iiextmetadatafilter: 'LicenseShortName|Artist|NonFree',
}

async function fileInfo(title) {
  const j = await api({ action: 'query', titles: title, ...IMAGEINFO })
  return j.query.pages[0]
}

const stripHtml = (s = '') =>
  String(s)
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()

/** 作者姓氏比对：忽略重音、大小写；日文名「Hiroshi Yoshida」与「Yoshida Hiroshi」均可 */
const fold = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
const artistMatches = (expected, actual) => {
  const parts = fold(expected)
    .split(/[\s.·-]+/)
    .filter((p) => p.length > 2)
  const got = fold(actual)
  return parts.some((p) => got.includes(p))
}

async function resolve(art) {
  let page = await fileInfo(art.wikimediaFile)
  let via = 'file'
  if (page.missing || !page.imageinfo) {
    await sleep(1500)
    const s = await api({ action: 'query', list: 'search', srsearch: art.fallbackQuery, srnamespace: '6', srlimit: '1' })
    const hit = s.query.search[0]
    if (!hit) return { ok: false, why: `文件缺失，且 fallbackQuery 无结果` }
    await sleep(1500)
    page = await fileInfo(hit.title)
    via = 'search'
  }
  const info = page.imageinfo?.[0]
  if (!info) return { ok: false, why: 'no imageinfo' }
  if (!/^image\/(jpeg|png|webp|tiff)$/.test(info.mime)) return { ok: false, why: `mime ${info.mime}` }
  const meta = info.extmetadata ?? {}
  if (meta.NonFree?.value === 'true') return { ok: false, why: 'non-free' }
  const artist = stripHtml(meta.Artist?.value)
  if (via === 'search' && !artistMatches(art.artistOriginal, artist))
    return { ok: false, why: `搜索首条「${page.title}」作者为「${artist}」，与 ${art.artistOriginal} 不符` }
  return {
    ok: true,
    via,
    title: page.title,
    sourceUrl: info.descriptionurl,
    downloadUrl: info.thumburl ?? info.url,
    license: stripHtml(meta.LicenseShortName?.value),
  }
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
  let last = null
  for (const edge of [MAX_EDGE, 1200, 1000]) {
    for (const quality of [82, 74, 66]) {
      if (sharp) {
        await sharp(src).rotate().resize({ width: edge, height: edge, fit: 'inside', withoutEnlargement: true }).webp({ quality }).toFile(out)
      } else {
        execFileSync(
          'ffmpeg',
          [
            '-y',
            '-loglevel',
            'error',
            '-i',
            src,
            '-vf',
            `scale='if(gt(iw,ih),min(${edge},iw),-2)':'if(gt(iw,ih),-2,min(${edge},ih))'`,
            '-frames:v',
            '1',
            '-c:v',
            'libwebp',
            '-quality',
            String(quality),
            '-compression_level',
            '6',
            out,
          ],
          { stdio: 'pipe' },
        )
      }
      last = { edge, quality, bytes: statSync(out).size }
      if (last.bytes <= MAX_BYTES) return last
    }
  }
  return last
}

/** 读取 WebP 像素尺寸（VP8 / VP8L / VP8X），用于前端预留宽高比、避免布局跳动 */
function webpSize(file) {
  const b = readFileSync(file)
  const chunk = b.toString('ascii', 12, 16)
  if (chunk === 'VP8X') return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) }
  if (chunk === 'VP8L') {
    const bits = b.readUInt32LE(21)
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
  }
  return { width: b.readUInt16LE(26) & 0x3fff, height: b.readUInt16LE(28) & 0x3fff }
}

async function download(url, file) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.ok) return writeFileSync(file, Buffer.from(await res.arrayBuffer()))
    if (attempt >= 5) throw new Error(`download ${res.status}`)
    await sleep(Number(res.headers.get('retry-after')) * 1000 || 4000 * attempt)
  }
}

// ---------------------------------------------------------------- main
if (!sharp && !hasFfmpeg()) {
  console.error('❌ 未找到 sharp，也未找到带 libwebp 的 ffmpeg。请 `npm i -D sharp` 或安装 ffmpeg 后重试。')
  process.exit(1)
}
mkdirSync(OUT_DIR, { recursive: true })
mkdirSync(TMP_DIR, { recursive: true })
console.log(`🖼  编码器：${sharp ? 'sharp' : 'ffmpeg'} → public/${PUBLIC_SUBDIR}/`)

const arts = JSON.parse(readFileSync(DATA_FILE, 'utf8'))
const failed = []
let totalBytes = 0
for (const art of arts) {
  if (ONLY && !ONLY.includes(art.songId)) continue
  const outFile = join(OUT_DIR, `${art.songId}.webp`)
  if (!FORCE && art.image && existsSync(outFile)) {
    totalBytes += statSync(outFile).size
    continue
  }
  const r = await resolve(art)
  if (!r.ok) {
    console.log(`✗ ${art.songId} ${art.titleJa}：${r.why}`)
    failed.push(art.songId)
    art.image = null
    continue
  }
  const tmp = join(TMP_DIR, `${art.songId}.src`)
  await download(r.downloadUrl, tmp)
  const enc = await encodeWebp(tmp, outFile)
  unlinkSync(tmp)
  const { width, height } = webpSize(outFile)
  totalBytes += enc.bytes
  if (r.via === 'search') {
    art.wikimediaFile = r.title
    art.sourceUrl = r.sourceUrl
  }
  art.image = `${PUBLIC_SUBDIR}/${art.songId}.webp`
  art.imageWidth = width
  art.imageHeight = height
  console.log(`✓ ${art.songId} ${art.titleJa} [${r.via}] ${width}x${height} q${enc.quality} ${(enc.bytes / 1024).toFixed(0)}KB  ← ${r.title}`)
  await sleep(1200)
}

writeFileSync(DATA_FILE, JSON.stringify(arts, null, 2) + '\n')
console.log(
  `\n共 ${arts.length} 幅，本地合计 ${(totalBytes / 1024 / 1024).toFixed(2)} MB${failed.length ? `；失败 ${failed.length}：${failed.join(', ')}` : '；全部成功'}`,
)
if (failed.length) process.exitCode = 1
