// 数据访问层：统一导入各篇章 JSON 并建立 id 索引，组件只从这里取数据。
//
//   · Part 2（amy-elma）沿用 v1.0 的导出名：songs / letters / locations / intertextualities / motifGraph …
//   · Part 3（plagiarism）以 plag* 前缀导出：plagSongs / plagChapters / plagIntertexts / plagMotifGraph …
//   · Part 4（gentou）以 gentou* 前缀导出：gentouSongs / gentouLiteraryWorks / gentouIntertexts / gentouMotifGraph …（曲目并入 allSongs）
//   · 全局播放器、氛围背景等跨篇章组件使用 allSongs / allSongById / songArcId。
import type {
  BaseSong,
  GentouChapter,
  GentouArtwork,
  GentouSong,
  Intertextuality,
  Letter,
  LiteraryWork,
  Location,
  MotifGraph,
  MotifNode,
  PlagiarismChapter,
  PlagiarismSong,
  Song,
  TapeSide,
} from '../types'
import songsJson from './arcs/amy-elma/songs.json'
import locationsJson from './arcs/amy-elma/locations.json'
import lettersJson from './arcs/amy-elma/letters.json'
import intertextJson from './arcs/amy-elma/intertextuality.json'
import motifsJson from './arcs/amy-elma/motifs.json'
import plagSongsJson from './arcs/plagiarism/songs.json'
import plagChaptersJson from './arcs/plagiarism/chapters.json'
import plagIntertextJson from './arcs/plagiarism/intertextuality.json'
import plagMotifsJson from './arcs/plagiarism/motifs.json'
import gentouSongsJson from './arcs/gentou/songs.json'
import gentouLiteraryJson from './arcs/gentou/literaryWorks.json'
import gentouIntertextJson from './arcs/gentou/intertextuality.json'
import gentouMotifsJson from './arcs/gentou/motifs.json'
import gentouArtworksJson from './arcs/gentou/artworks.json'

const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]))

// ———————— Part 2 · 时空书信 ————————

export const songs = songsJson as Song[]
export const locations = locationsJson as Location[]
/** 已按 order 排序，时间轴直接使用 */
export const letters = [...(lettersJson as Letter[])].sort((a, b) => a.order - b.order)
export const intertextualities = intertextJson as Intertextuality[]
export const motifGraph = motifsJson as MotifGraph

export const songById = byId(songs)
export const locationById = byId(locations)
export const letterById = byId(letters)
export const intertextById = byId(intertextualities)
export const motifById: Map<string, MotifNode> = byId(motifGraph.nodes)

/** 某曲目参与的所有互文条目（多对多反查） */
export const intertextsBySong = (songId: string) =>
  intertextualities.filter((i) => i.references.some((r) => r.songId === songId))

/** 某意象关联的曲目 */
export const songsByMotif = (motifId: string) => songs.filter((s) => s.motifIds.includes(motifId))

// ———————— Part 3 · 盗作与创作 ————————

/** 按卡带面 + 曲序排列：A1…A14、B1…B5 */
export const plagSongs = [...(plagSongsJson as PlagiarismSong[])].sort(
  (a, b) => a.side.localeCompare(b.side) || a.trackNumber - b.trackNumber,
)
/** 已按 order 排序，时代轴直接使用 */
export const plagChapters = [...(plagChaptersJson as PlagiarismChapter[])].sort((a, b) => a.order - b.order)
export const plagIntertexts = plagIntertextJson as Intertextuality[]
export const plagMotifGraph = plagMotifsJson as MotifGraph

export const plagSongById = byId(plagSongs)
export const plagChapterById = byId(plagChapters)
export const plagIntertextById = byId(plagIntertexts)
export const plagMotifById: Map<string, MotifNode> = byId(plagMotifGraph.nodes)

export const plagSongsBySide = (side: TapeSide) => plagSongs.filter((s) => s.side === side)
export const plagChaptersBySide = (side: TapeSide) => plagChapters.filter((c) => c.side === side)
/** 某曲目参与的互文条目（含跨篇章条目） */
export const plagIntertextsBySong = (songId: string) =>
  plagIntertexts.filter((i) => i.references.some((r) => r.songId === songId))
export const plagSongsByMotif = (motifId: string) => plagSongs.filter((s) => s.motifIds.includes(motifId))

/** Part 3 与 Part 2 共享的意象 id（如 motif-summer / motif-moonlight / motif-music） */
export const sharedMotifIds: ReadonlySet<string> = new Set(
  plagMotifGraph.nodes.map((m) => m.id).filter((id) => motifById.has(id)),
)

// ———————— Part 4 · 幻燈画廊 ————————

/** 按画集曲序排列：第 1 章 1–15，第 2 章 16–25 */
export const gentouSongs = [...(gentouSongsJson as GentouSong[])].sort((a, b) => a.trackNumber - b.trackNumber)
export const gentouLiteraryWorks = gentouLiteraryJson as LiteraryWork[]
export const gentouIntertexts = gentouIntertextJson as Intertextuality[]
export const gentouMotifGraph = gentouMotifsJson as MotifGraph

export const gentouSongById = byId(gentouSongs)
export const gentouLiteraryWorkById = byId(gentouLiteraryWorks)
export const gentouIntertextById = byId(gentouIntertexts)
export const gentouMotifById: Map<string, MotifNode> = byId(gentouMotifGraph.nodes)

export const gentouSongsByChapter = (chapter: GentouChapter) => gentouSongs.filter((s) => s.chapter === chapter)
/** 某曲目参与的互文条目（含跨篇章条目） */
export const gentouIntertextsBySong = (songId: string) =>
  gentouIntertexts.filter((i) => i.references.some((r) => r.songId === songId))
export const gentouSongsByMotif = (motifId: string) => gentouSongs.filter((s) => s.motifIds.includes(motifId))
/** Part 4 与 Part 2 / Part 3 共享的意象 id → 出现的篇章 */
export const gentouSharedMotifParts: ReadonlyMap<string, string[]> = new Map(
  gentouMotifGraph.nodes
    .map((m) => [m.id, [motifById.has(m.id) && 'Part 2', plagMotifById.has(m.id) && 'Part 3'].filter(Boolean) as string[]] as const)
    .filter(([, parts]) => parts.length > 0),
)
export const gentouSharedMotifIds: ReadonlySet<string> = new Set(gentouSharedMotifParts.keys())

/** 某曲目对应的文学原著档案 */
/**
 * 画集封面：每首曲目一张 4:3 插画，本地 WebP 两档——
 * public/images/arcs/gentou/covers/<songId>.webp（1600px，大画框）与 <songId>-sm.webp（640px，展墙 / 图鉴缩略）。
 */
export const gentouCoverSrc = (songId: string, size: 'sm' | 'lg' = 'lg') =>
  `${import.meta.env.BASE_URL}images/arcs/gentou/covers/${songId}${size === 'sm' ? '-sm' : ''}.webp`

/** 每首曲目对应的名画（本地 WebP） */
export const gentouArtworks = gentouArtworksJson as GentouArtwork[]
export const gentouArtworkBySong: ReadonlyMap<string, GentouArtwork> = new Map(gentouArtworks.map((a) => [a.songId, a]))
/** 名画本地地址：BASE_URL 在 GitHub Pages（base: './'）与本地开发下都正确 */
export const artworkSrc = (a: GentouArtwork) => (a.image ? `${import.meta.env.BASE_URL}${a.image.replace(/^\/+/, '')}` : null)

export const gentouLiteraryWorksBySong = (songId: string) =>
  gentouLiteraryWorks.filter((w) => w.relatedSongIds.includes(songId))

// ———————— 跨篇章聚合（全局播放器） ————————

export type AnySong = Song | PlagiarismSong | GentouSong

/** 全部已开放篇章的曲目，按篇章顺序（Part 2 → Part 3 → Part 4）与曲序排列；播放器续播也按此顺序 */
export const allSongs: AnySong[] = [...songs, ...plagSongs, ...gentouSongs]
export const allSongById = byId<AnySong>(allSongs)

/** 曲目所属篇章 id（未知曲目为 null） */
export const songArcId = (songId: string | null | undefined) => (songId ? (allSongById.get(songId)?.arc ?? null) : null)

/** 同一篇章内的曲目列表（播放器「上一首 / 下一首」在篇章内循环） */
export const songsInArc = (arcId: string): AnySong[] => allSongs.filter((s) => s.arc === arcId)

export const isPlagiarismSong = (s: BaseSong | null | undefined): s is PlagiarismSong => s?.arc === 'plagiarism'
export const isGentouSong = (s: BaseSong | null | undefined): s is GentouSong => s?.arc === 'gentou'

/** Part 4 两章的日文章名 */
export const GENTOU_CHAPTER_LABEL: Record<GentouChapter, { ja: string; zh: string; no: number }> = {
  'summer-portrait': { ja: '夏の肖像', zh: '夏之肖像', no: 1 },
  'dancing-animals': { ja: '踊る動物', zh: '起舞的动物', no: 2 },
}

const ALBUM_LABEL_JA: Record<string, string> = {
  dakaboku: '『だから僕は音楽を辞めた』',
  elma: '『エルマ』',
  plagiarism: '『盗作』',
  creation: '『創作』',
  gentou: '『幻燈』',
}
/** 曲目所属专辑的日文书名号标签；Part 3 附带卡带面，如「『盗作』Side A」；Part 4 附带章名，如「『幻燈』夏の肖像」 */
export const albumLabelJa = (s: AnySong) => {
  const label = ALBUM_LABEL_JA[s.album] ?? s.album
  if (isPlagiarismSong(s)) return `${label} Side ${s.side}`
  if (isGentouSong(s)) return `${label}${GENTOU_CHAPTER_LABEL[s.chapter].ja}`
  return label
}
