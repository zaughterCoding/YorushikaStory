// 数据访问层：统一导入各篇章 JSON 并建立 id 索引，组件只从这里取数据。
//
//   · Part 2（amy-elma）沿用 v1.0 的导出名：songs / letters / locations / intertextualities / motifGraph …
//   · Part 3（plagiarism）以 plag* 前缀导出：plagSongs / plagChapters / plagIntertexts / plagMotifGraph …
//   · Part 4（gentou）以 gentou* 前缀导出：gentouSongs / gentouLiteraryWorks / gentouIntertexts / gentouMotifGraph …（曲目并入 allSongs）
//   · Part 5（nininshou）以 ninin* 前缀导出：nininSongs / nininLetters / nininIntertexts / nininMotifGraph …（曲目并入 allSongs）
//   · Part 1（natsukusa）以 natsu* 前缀导出：natsuSongs / natsuScenes / natsuIntertexts / natsuMotifGraph …（曲目并入 allSongs，排在最前）
//   · Part 6（extras）以 extra* 前缀导出：extraSongs / extraIntertexts / extraMotifGraph …（曲目并入 allSongs，排在最后）
//   · 全局播放器、氛围背景等跨篇章组件使用 allSongs / allSongById / songArcId。
import type {
  BaseSong,
  Correspondence,
  ExtraCategory,
  ExtraSong,
  GentouChapter,
  GentouArtwork,
  GentouSong,
  Intertextuality,
  Letter,
  LiteraryWork,
  Location,
  MotifGraph,
  MotifNode,
  NatsuRoll,
  NatsuScene,
  NatsuSong,
  NininAct,
  NininSong,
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
import nininSongsJson from './arcs/nininshou/songs.json'
import nininLettersJson from './arcs/nininshou/correspondences.json'
import nininIntertextJson from './arcs/nininshou/intertextuality.json'
import nininMotifsJson from './arcs/nininshou/motifs.json'
import natsuSongsJson from './arcs/natsukusa/songs.json'
import natsuScenesJson from './arcs/natsukusa/scenes.json'
import natsuIntertextJson from './arcs/natsukusa/intertextuality.json'
import natsuMotifsJson from './arcs/natsukusa/motifs.json'
import extraSongsJson from './arcs/extras/songs.json'
import extraIntertextJson from './arcs/extras/intertextuality.json'
import extraMotifsJson from './arcs/extras/motifs.json'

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
export const gentouSongs = [...(gentouSongsJson as unknown as GentouSong[])].sort((a, b) => a.trackNumber - b.trackNumber)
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

// ———————— Part 5 · 二人称 ————————

/** 按曲序排列：第一幕 1–5 / 第二幕 6–12 / 第三幕 13–18 / 第四幕 19–22 */
export const nininSongs = [...(nininSongsJson as NininSong[])].sort((a, b) => a.trackNumber - b.trackNumber)
/** 已按 order 排序：书简队列直接使用 */
export const nininLetters = [...(nininLettersJson as Correspondence[])].sort((a, b) => a.order - b.order)
export const nininIntertexts = nininIntertextJson as Intertextuality[]
export const nininMotifGraph = nininMotifsJson as MotifGraph

export const nininSongById = byId(nininSongs)
export const nininLetterById = byId(nininLetters)
export const nininIntertextById = byId(nininIntertexts)
export const nininMotifById: Map<string, MotifNode> = byId(nininMotifGraph.nodes)

export const NININ_ACTS: NininAct[] = ['act-1', 'act-2', 'act-3', 'act-4']
/** 四幕标签（取自曲目的 actLabelZh） */
export const NININ_ACT_LABEL: Record<NininAct, { no: number; zh: string }> = {
  'act-1': { no: 1, zh: '序章与初识' },
  'act-2': { no: 2, zh: '诗稿与引用' },
  'act-3': { no: 3, zh: '裂痕与悬疑' },
  'act-4': { no: 4, zh: '终章与回响' },
}
export const nininSongsByAct = (act: NininAct) => nininSongs.filter((s) => s.act === act)
export const nininLettersByAct = (act: NininAct) => nininLetters.filter((l) => l.act === act)
/** 某曲目参与的互文条目（含跨篇章条目） */
export const nininIntertextsBySong = (songId: string) =>
  nininIntertexts.filter((i) => i.references.some((r) => r.songId === songId))
/** 某封书简关联曲目所涉及的全部互文条目（去重，保持原顺序） */
export const nininIntertextsByLetter = (letterId: string) => {
  const songIds = new Set(nininLetterById.get(letterId)?.relatedSongIds ?? [])
  return nininIntertexts.filter((i) => i.references.some((r) => songIds.has(r.songId)))
}
export const nininSongsByMotif = (motifId: string) => nininSongs.filter((s) => s.motifIds.includes(motifId))
/** 某曲目所属的第一封书简 */
export const nininLetterBySong = (songId: string) => nininLetterById.get(nininSongById.get(songId)?.correspondenceIds[0] ?? '') ?? null
/** Part 5 与 Part 2 / 3 / 4 共享的意象 id → 出现的篇章 */
export const nininSharedMotifParts: ReadonlyMap<string, string[]> = new Map(
  nininMotifGraph.nodes
    .map(
      (m) =>
        [
          m.id,
          [motifById.has(m.id) && 'Part 2', plagMotifById.has(m.id) && 'Part 3', gentouMotifById.has(m.id) && 'Part 4'].filter(Boolean) as string[],
        ] as const,
    )
    .filter(([, parts]) => parts.length > 0),
)

// ———————— Part 1 · 夏草与败犬 ————————

/** 按胶片帧序排列：Roll 01 01A–07A，Roll 02 08A–16A */
export const natsuSongs = [...(natsuSongsJson as unknown as NatsuSong[])].sort((a, b) => a.frameCode.localeCompare(b.frameCode))
/** 已按 order 排序：胶片场景队列直接使用 */
export const natsuScenes = [...(natsuScenesJson as NatsuScene[])].sort((a, b) => a.order - b.order)
export const natsuIntertexts = natsuIntertextJson as Intertextuality[]
export const natsuMotifGraph = natsuMotifsJson as MotifGraph

export const natsuSongById = byId(natsuSongs)
export const natsuSceneById = byId(natsuScenes)
export const natsuIntertextById = byId(natsuIntertexts)
export const natsuMotifById: Map<string, MotifNode> = byId(natsuMotifGraph.nodes)

export const NATSU_ROLLS: NatsuRoll[] = ['roll-01', 'roll-02']
/** 两卷胶片对应的迷你专辑 */
export const NATSU_ROLL_LABEL: Record<NatsuRoll, { no: number; ja: string; zh: string; year: number }> = {
  'roll-01': { no: 1, ja: '夏草が邪魔をする', zh: '夏草碍事', year: 2017 },
  'roll-02': { no: 2, ja: '負け犬にアンコールはいらない', zh: '败犬不需要安可', year: 2018 },
}
export const natsuSongsByRoll = (roll: NatsuRoll) => natsuSongs.filter((s) => s.roll === roll)
export const natsuScenesByRoll = (roll: NatsuRoll) => natsuScenes.filter((s) => s.roll === roll)
/** 某曲目参与的互文条目（含跨篇章条目） */
export const natsuIntertextsBySong = (songId: string) =>
  natsuIntertexts.filter((i) => i.references.some((r) => r.songId === songId))
export const natsuSongsByMotif = (motifId: string) => natsuSongs.filter((s) => s.motifIds.includes(motifId))
/** 某曲目所属的第一个胶片场景 */
export const natsuSceneBySong = (songId: string) => natsuSceneById.get(natsuSongById.get(songId)?.sceneIds[0] ?? '') ?? null
/** Part 1 与 Part 2~5 共享的意象 id → 出现的篇章 */
export const natsuSharedMotifParts: ReadonlyMap<string, string[]> = new Map(
  natsuMotifGraph.nodes
    .map(
      (m) =>
        [
          m.id,
          [
            motifById.has(m.id) && 'Part 2',
            plagMotifById.has(m.id) && 'Part 3',
            gentouMotifById.has(m.id) && 'Part 4',
            nininMotifById.has(m.id) && 'Part 5',
          ].filter(Boolean) as string[],
        ] as const,
    )
    .filter(([, parts]) => parts.length > 0),
)

// ———————— Part 6 · 拾遗馆 ————————

/** 按发行日期排列（trackNumber 与之同序）：单曲架从左到右直接使用 */
export const extraSongs = [...(extraSongsJson as unknown as ExtraSong[])].sort(
  (a, b) => a.releaseDate.localeCompare(b.releaseDate) || a.trackNumber - b.trackNumber,
)
export const extraIntertexts = extraIntertextJson as Intertextuality[]
export const extraMotifGraph = extraMotifsJson as MotifGraph

export const extraSongById = byId(extraSongs)
export const extraIntertextById = byId(extraIntertexts)
export const extraMotifById: Map<string, MotifNode> = byId(extraMotifGraph.nodes)

export const EXTRA_CATEGORIES: ExtraCategory[] = ['anime_tiein', 'drama_movie', 'tribute_cover', 'standalone']
/** zh：完整分类名；short：单曲架筛选胶囊；en：封套微标 */
export const EXTRA_CATEGORY_LABEL: Record<ExtraCategory, { zh: string; short: string; en: string }> = {
  anime_tiein: { zh: '动画联动单曲', short: '动画联动', en: 'ANIME TIE-IN' },
  drama_movie: { zh: '剧场版主题曲', short: '影视・CM', en: 'FILM · CM' },
  tribute_cover: { zh: '致敬翻唱企划', short: '致敬翻唱', en: 'TRIBUTE' },
  standalone: { zh: '独立新单', short: '独立新单', en: 'NEW SINGLE' },
}
export const extraSongsByCategory = (category: ExtraCategory) => extraSongs.filter((s) => s.category === category)
/** 按发行年份分组（升序），单曲架的年份隔板使用 */
export const extraYears: number[] = [...new Set(extraSongs.map((s) => s.year))].sort((a, b) => a - b)
export const extraSongsByYear = (year: number) => extraSongs.filter((s) => s.year === year)
/** 某曲目参与的互文条目（含跨篇章条目） */
export const extraIntertextsBySong = (songId: string) =>
  extraIntertexts.filter((i) => i.references.some((r) => r.songId === songId))
export const extraSongsByMotif = (motifId: string) => extraSongs.filter((s) => s.motifIds.includes(motifId))
/** Part 6 与 Part 1~5 共享的意象 id → 出现的篇章 */
export const extraSharedMotifParts: ReadonlyMap<string, string[]> = new Map(
  extraMotifGraph.nodes
    .map(
      (m) =>
        [
          m.id,
          [
            natsuMotifById.has(m.id) && 'Part 1',
            motifById.has(m.id) && 'Part 2',
            plagMotifById.has(m.id) && 'Part 3',
            gentouMotifById.has(m.id) && 'Part 4',
            nininMotifById.has(m.id) && 'Part 5',
          ].filter(Boolean) as string[],
        ] as const,
    )
    .filter(([, parts]) => parts.length > 0),
)

// ———————— 跨篇章聚合（全局播放器） ————————

export type AnySong = NatsuSong | Song | PlagiarismSong | GentouSong | NininSong | ExtraSong

/** 全部篇章的曲目，按篇章顺序（Part 1 → Part 6）与曲序排列；播放器续播也按此顺序 */
export const allSongs: AnySong[] = [...natsuSongs, ...songs, ...plagSongs, ...gentouSongs, ...nininSongs, ...extraSongs]
export const allSongById = byId<AnySong>(allSongs)

/** 曲目所属篇章 id（未知曲目为 null） */
export const songArcId = (songId: string | null | undefined) => (songId ? (allSongById.get(songId)?.arc ?? null) : null)

/** 同一篇章内的曲目列表（播放器「上一首 / 下一首」在篇章内循环） */
export const songsInArc = (arcId: string): AnySong[] => allSongs.filter((s) => s.arc === arcId)

export const isPlagiarismSong = (s: BaseSong | null | undefined): s is PlagiarismSong => s?.arc === 'plagiarism'
export const isGentouSong = (s: BaseSong | null | undefined): s is GentouSong => s?.arc === 'gentou'
export const isNininSong = (s: BaseSong | null | undefined): s is NininSong => s?.arc === 'nininshou'
export const isNatsuSong = (s: BaseSong | null | undefined): s is NatsuSong => s?.arc === 'natsukusa'
export const isExtraSong = (s: BaseSong | null | undefined): s is ExtraSong => s?.arc === 'extras'

/** Part 4 两章的日文章名 */
export const GENTOU_CHAPTER_LABEL: Record<GentouChapter, { ja: string; zh: string; no: number }> = {
  'summer-portrait': { ja: '夏の肖像', zh: '夏之肖像', no: 1 },
  'dancing-animals': { ja: '踊る動物', zh: '起舞的动物', no: 2 },
}

const ALBUM_LABEL_JA: Record<string, string> = {
  natsukusa: '『夏草が邪魔をする』',
  makeinu: '『負け犬にアンコールはいらない』',
  dakaboku: '『だから僕は音楽を辞めた』',
  elma: '『エルマ』',
  plagiarism: '『盗作』',
  creation: '『創作』',
  gentou: '『幻燈』',
  nininshou: '『二人称』',
  extras: '「拾遗单曲」',
}
/** 曲目所属专辑的日文书名号标签；Part 3 附带卡带面，如「『盗作』Side A」；Part 4 附带章名，如「『幻燈』夏の肖像」；Part 6 统一为「拾遗单曲」 */
export const albumLabelJa = (s: AnySong) => {
  const label = ALBUM_LABEL_JA[s.album] ?? s.album
  if (isPlagiarismSong(s)) return `${label} Side ${s.side}`
  if (isGentouSong(s)) return `${label}${GENTOU_CHAPTER_LABEL[s.chapter].ja}`
  return label
}
