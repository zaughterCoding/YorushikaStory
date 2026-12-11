#!/usr/bin/env node
// 圣地实景图抓取脚本：从 Wikimedia Commons 检索自由协议照片 → 压缩为本地 WebP → 回写 locations.json 的 photo 字段。
//
// 用法：
//   node scripts/fetch-location-photos.mjs            # 抓取缺图地点（已有且文件存在的跳过）
//   node scripts/fetch-location-photos.mjs --dry      # 只列出每个地点的候选图，不下载、不写文件
//   node scripts/fetch-location-photos.mjs --force    # 全部重新抓取
//   node scripts/fetch-location-photos.mjs --only=loc-visby-ringmuren,loc-lund-cathedral
//
// 图片处理：优先使用 sharp（若已安装），否则使用本机 ffmpeg（需带 libwebp）。
// 约束：只接受 CC0 / CC BY / CC BY-SA / Public Domain 的非 SVG 位图；
//       未成功落地的地点一律写 photo: null，绝不写入不存在的路径。
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync, unlinkSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import { execFileSync } from 'node:child_process'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DATA_FILE = join(ROOT, 'src', 'data', 'arcs', 'amy-elma', 'locations.json')
const OUT_DIR = join(ROOT, 'public', 'images', 'locations')
const TMP_DIR = join(ROOT, 'node_modules', '.cache', 'location-photos')
const API = 'https://commons.wikimedia.org/w/api.php'
// Wikimedia 要求自动化客户端带可识别的 User-Agent
const UA = 'YorushikaArchive-PhotoFetcher/1.0 (https://github.com/zaughterCoding/YorushikaArchive)'

const MAX_EDGE = 1000
const MAX_BYTES = 150 * 1024
const MIN_SRC_WIDTH = 1000

const args = process.argv.slice(2)
const DRY = args.includes('--dry')
const FORCE = args.includes('--force')
const ONLY = args.find((a) => a.startsWith('--only='))?.slice(7).split(',').filter(Boolean)

/**
 * 每个地点的检索策略：
 *   pin      —— 人工核对过的 Commons 文件名（优先尝试，仍会校验协议）
 *   categories—— Commons 分类（比全文检索更精准）
 *   queries  —— 依次尝试的英文 / 瑞典语关键词
 *   captionZh—— 写入 photo.captionZh 的简短画面说明
 *   skip     —— 无固定地标的抽象节点，直接写 null
 */
const PLAN = {
  'loc-stockholm-gamla-stan': {
    queries: ['Tyska skolgränd Stockholm', 'Gamla stan alley Stockholm', 'Gamla stan street Stockholm'],
    captionZh: '老城石板窄巷',
  },
  'loc-stockholm-jarnpojken': {
    queries: ['Järnpojken Stockholm', 'Iron Boy statue Stockholm', 'Pojke som tittar på månen'],
    captionZh: '仰望月亮的铁男孩',
  },
  'loc-stockholm-st-george': {
    pin: 'File:Stockholm - Köpmanbrinken -statue of St George and the dragon (replica from 1912 by Alfred Ohlson) 20211019.jpg',
    queries: ['Sankt Göran och draken Köpmanbrinken', 'St George and the Dragon Köpmantorget Stockholm', 'Köpmantorget Stockholm'],
    captionZh: '商人坡上的圣乔治屠龙像',
  },
  'loc-visby-ringmuren': {
    pin: 'File:Visby ringmur September 2020 08.jpg',
    queries: ['Visby ringmur Norderport', 'Visby ringmur', 'Visby city wall'],
    captionZh: '维斯比石灰岩城墙',
  },
  'loc-visby-botaniska': {
    queries: ['Botaniska trädgården Visby', 'Visby botanical garden', 'S:t Olofs kyrkoruin Visby'],
    captionZh: '植物园里的圣奥洛夫遗址',
  },
  'loc-visby-st-karin': {
    pin: 'File:Karins kyrkoruin, Visby, 20230625 - 10.jpg',
    queries: ['S:ta Karins kyrkoruin Visby', 'St Karin church ruin Visby', 'Stora torget Visby'],
    captionZh: '圣卡琳教堂无顶石拱',
  },
  'loc-visby-almedalen-coast': {
    queries: ['Almedalen Visby', 'Visby strandpromenaden', 'Visby beach promenade'],
    captionZh: '阿尔梅达伦海岸',
  },
  'loc-visby-windmill': {
    pin: 'File:Muíño Plågan.jpg',
    queries: ['windmill Plågan Visby', 'windmill Visby'],
    captionZh: '城墙外的木风车',
  },
  'loc-visby-hogklint': {
    queries: ['Högklint Gotland', 'Högklint cliff', 'Högklint naturreservat'],
    captionZh: '霍格克林特海崖',
  },
  'loc-gotland-rute-church': {
    queries: ['Rute kyrka Gotland', 'Rute church Gotland'],
    captionZh: '林间的鲁特教堂',
  },
  'loc-faro-langhammars': {
    queries: ['Langhammars Fårö', 'Langhammar raukar', 'Fårö raukar'],
    captionZh: '法罗岛海蚀柱群',
  },
  'loc-lund-allhelgonakyrkan': {
    categories: ['Category:Allhelgonakyrkan, Lund'],
    queries: ['Allhelgonakyrkan, Lund'],
    captionZh: '诸圣教堂红砖尖塔',
  },
  'loc-lund-cathedral': {
    pin: 'File:Exterior of Lunds domkyrka (02).jpg',
    queries: ['Lunds domkyrka exterior', 'Lund Cathedral', 'Lunds domkyrka'],
    captionZh: '隆德大教堂双塔',
  },
  'loc-lund-kiliansgatan': {
    queries: ['Kiliansgatan Lund', 'Lund old town street', 'Lund gata kullersten'],
    captionZh: '隆德鹅卵石老街',
  },
  'loc-lund-bantorget': {
    queries: ['Bantorget Lund', 'Grand Hotel Lund Bantorget'],
    captionZh: '车站前的班托格广场',
  },
  'loc-jonkoping-lake-vattern': {
    pin: 'File:Jönköping beach 2019 1.jpg',
    queries: ['Vätterstranden Jönköping', 'Vättern Jönköping beach', 'Jönköping Vättern'],
    captionZh: '韦特恩湖南岸',
  },
  'loc-linkoping-gamla': {
    queries: ['Gamla Linköping', 'Gamla Linköping open-air museum'],
    captionZh: '林雪平旧城木屋街',
  },
  'loc-sweden-railway': { skip: true },
}

// ---------------------------------------------------------------- helpers
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function api(params) {
  const url = `${API}?${new URLSearchParams({ format: 'json', formatversion: '2', origin: '*', ...params })}`
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.ok) return res.json()
    if (attempt >= 4) throw new Error(`API ${res.status}: ${url}`)
    await sleep(1500 * attempt)
  }
}

const IMAGE_PROPS = {
  prop: 'imageinfo',
  iiprop: 'url|size|mime|extmetadata',
  iiurlwidth: '1600',
  iiextmetadatafilter: 'LicenseShortName|Artist|Credit|NonFree|ObjectName|ImageDescription',
}

async function searchFiles(query) {
  const data = await api({
    action: 'query',
    generator: 'search',
    gsrsearch: `${query} filetype:bitmap`,
    gsrnamespace: '6',
    gsrlimit: '15',
    ...IMAGE_PROPS,
  })
  // generator 结果无序，按 search 排名 index 还原
  return (data.query?.pages ?? []).sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
}

async function categoryFiles(category) {
  const data = await api({
    action: 'query',
    generator: 'categorymembers',
    gcmtitle: category,
    gcmtype: 'file',
    gcmlimit: '30',
    ...IMAGE_PROPS,
  })
  return data.query?.pages ?? []
}

async function fileByTitle(title) {
  const data = await api({ action: 'query', titles: title, ...IMAGE_PROPS })
  return (data.query?.pages ?? []).filter((p) => !p.missing)
}

const stripHtml = (s = '') =>
  s
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim()

function normalizeLicense(raw) {
  const s = stripHtml(raw)
  if (/^public domain$/i.test(s) || /^PD\b/i.test(s)) return 'Public Domain'
  if (/^CC0/i.test(s)) return 'CC0'
  const m = s.match(/^CC[- ]BY(-SA)?[- ](\d(?:\.\d)?)/i)
  if (m) return `CC BY${m[1] ? '-SA' : ''} ${m[2]}`
  return null // 其余（含 NC/ND、GFDL-only、商标等）一律不收
}

/** 校验候选：非 SVG 位图、分辨率足够、自由协议 */
function evaluate(page) {
  const info = page.imageinfo?.[0]
  if (!info) return { ok: false, why: 'no imageinfo' }
  if (!/^image\/(jpeg|png|webp|tiff)$/.test(info.mime)) return { ok: false, why: `mime ${info.mime}` }
  if (Math.max(info.width, info.height) < MIN_SRC_WIDTH) return { ok: false, why: `too small ${info.width}x${info.height}` }
  if (info.width < info.height * 0.9) return { ok: false, why: 'portrait' } // 明信片框为横版
  const meta = info.extmetadata ?? {}
  if (meta.NonFree?.value === 'true') return { ok: false, why: 'non-free' }
  const license = normalizeLicense(meta.LicenseShortName?.value ?? '')
  if (!license) return { ok: false, why: `license "${meta.LicenseShortName?.value}"` }
  const artist = stripHtml(meta.Artist?.value) || stripHtml(meta.Credit?.value) || 'Unknown author'
  return {
    ok: true,
    title: page.title,
    license,
    credit: `Photo by ${artist.slice(0, 80)} / Wikimedia Commons`,
    sourceUrl: info.descriptionurl,
    downloadUrl: info.thumburl ?? info.url,
    size: `${info.width}x${info.height}`,
  }
}

async function findCandidate(id, plan) {
  const seen = new Set()
  const pool = []
  if (plan.pin) pool.push(...(await fileByTitle(plan.pin)))
  for (const cat of plan.categories ?? []) {
    pool.push(...(await categoryFiles(cat)))
    await sleep(300)
  }
  for (const q of plan.queries ?? []) {
    pool.push(...(await searchFiles(q)))
    await sleep(300)
  }
  const accepted = []
  for (const page of pool) {
    if (seen.has(page.title)) continue
    seen.add(page.title)
    const r = evaluate(page)
    if (r.ok) accepted.push(r)
    if (DRY && accepted.length >= 5) break
    if (!DRY && accepted.length >= 1) break
  }
  return accepted
}

// ---------------------------------------------------------------- image encoding
let sharp = null
try {
  sharp = (await import('sharp')).default
} catch {
  /* 未安装 sharp，走 ffmpeg */
}

function hasFfmpeg() {
  try {
    return execFileSync('ffmpeg', ['-hide_banner', '-encoders'], { stdio: 'pipe' }).toString().includes('libwebp')
  } catch {
    return false
  }
}

/** 先降质量（80→56），仍超 150KB 再缩小宽边（1000→900→800），细节繁密的花木照片需要 */
async function encodeWebp(srcFile, outFile) {
  let last = null
  for (const edge of [MAX_EDGE, 900, 800]) {
    for (const quality of [80, 72, 64, 56]) {
      if (sharp) {
        await sharp(srcFile)
          .rotate()
          .resize({ width: edge, height: edge, fit: 'inside', withoutEnlargement: true })
          .webp({ quality })
          .toFile(outFile)
      } else {
        execFileSync(
          'ffmpeg',
          [
            '-y', '-loglevel', 'error', '-i', srcFile,
            '-vf', `scale='if(gt(iw,ih),min(${edge},iw),-2)':'if(gt(iw,ih),-2,min(${edge},ih))'`,
            '-frames:v', '1', '-c:v', 'libwebp', '-quality', String(quality), '-compression_level', '6',
            outFile,
          ],
          { stdio: 'pipe' },
        )
      }
      last = { edge, quality, bytes: statSync(outFile).size }
      if (last.bytes <= MAX_BYTES) return last
    }
  }
  return last
}

async function download(url, file) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } })
    if (res.ok) {
      writeFileSync(file, Buffer.from(await res.arrayBuffer()))
      return
    }
    if (attempt >= 4) throw new Error(`download ${res.status}`)
    await sleep(2000 * attempt)
  }
}

// ---------------------------------------------------------------- JSON 输出（短数组保持单行，贴合原文件风格）
function formatJson(value, indent = '') {
  const next = indent + '  '
  if (Array.isArray(value)) {
    if (!value.length) return '[]'
    if (value.every((v) => v === null || typeof v !== 'object')) {
      const inline = `[${value.map((v) => JSON.stringify(v)).join(', ')}]`
      if (inline.length <= 50) return inline
    }
    return `[\n${value.map((v) => next + formatJson(v, next)).join(',\n')}\n${indent}]`
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).filter(([, v]) => v !== undefined)
    return `{\n${entries.map(([k, v]) => `${next}${JSON.stringify(k)}: ${formatJson(v, next)}`).join(',\n')}\n${indent}}`
  }
  return JSON.stringify(value)
}

// ---------------------------------------------------------------- main
const locations = JSON.parse(readFileSync(DATA_FILE, 'utf8'))
if (!DRY) {
  if (!sharp && !hasFfmpeg()) {
    console.error('❌ 未找到 sharp，也未找到带 libwebp 的 ffmpeg。请 `npm i -D sharp` 或安装 ffmpeg 后重试。')
    process.exit(1)
  }
  mkdirSync(OUT_DIR, { recursive: true })
  mkdirSync(TMP_DIR, { recursive: true })
  console.log(`🖼  编码器：${sharp ? 'sharp' : 'ffmpeg'}`)
}

const summary = []
for (const loc of locations) {
  if (ONLY && !ONLY.includes(loc.id)) continue
  const plan = PLAN[loc.id] ?? { queries: [loc.nameEn.replace(/\(.*?\)/g, '').trim()] }
  const rel = `images/locations/${loc.id}.webp`
  const outFile = join(OUT_DIR, `${loc.id}.webp`)

  if (plan.skip) {
    if (!DRY) loc.photo = null
    summary.push([loc.id, 'skip（抽象节点）'])
    continue
  }
  if (!DRY && !FORCE && loc.photo?.url && existsSync(join(ROOT, 'public', loc.photo.url))) {
    summary.push([loc.id, '已存在，跳过'])
    continue
  }

  try {
    const candidates = await findCandidate(loc.id, plan)
    if (DRY) {
      console.log(`\n■ ${loc.id}`)
      if (!candidates.length) console.log('   （无合规候选）')
      for (const c of candidates) console.log(`   - ${c.title}  [${c.size}] ${c.license} · ${c.credit}`)
      continue
    }
    const pick = candidates[0]
    if (!pick) {
      loc.photo = null
      summary.push([loc.id, '无合规候选 → null'])
      continue
    }
    const tmp = join(TMP_DIR, `${loc.id}.src`)
    await download(pick.downloadUrl, tmp)
    const { edge, quality, bytes } = await encodeWebp(tmp, outFile)
    unlinkSync(tmp)
    if (!existsSync(outFile)) throw new Error('输出文件不存在')
    loc.photo = {
      url: rel,
      ...(plan.captionZh ? { captionZh: plan.captionZh } : {}),
      credit: pick.credit,
      license: pick.license,
      sourceUrl: pick.sourceUrl,
    }
    summary.push([loc.id, `✓ ${pick.title} · ${pick.license} · ${edge}px q${quality} · ${(bytes / 1024).toFixed(0)}KB`])
  } catch (e) {
    // 失败时不保留半成品，也不写入路径
    if (existsSync(outFile) && !loc.photo?.url) unlinkSync(outFile)
    if (!loc.photo?.url || !existsSync(join(ROOT, 'public', loc.photo.url))) loc.photo = null
    summary.push([loc.id, `✗ ${e.message} → null`])
  }
  await sleep(500)
}

if (!DRY) {
  // 最终一致性校验：任何指向不存在文件的 photo 都降级为 null
  for (const loc of locations) {
    if (loc.photo?.url && !existsSync(join(ROOT, 'public', loc.photo.url))) loc.photo = null
    if (loc.photo === undefined) loc.photo = null
  }
  writeFileSync(DATA_FILE, formatJson(locations) + '\n')
  console.log('\n📍 结果')
  for (const [id, msg] of summary) console.log(`  ${id.padEnd(30)} ${msg}`)
  const n = locations.filter((l) => l.photo).length
  console.log(`\n共 ${n}/${locations.length} 个地点有实景图，已回写 src/data/arcs/amy-elma/locations.json`)
}
