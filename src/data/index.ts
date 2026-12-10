// 数据访问层：统一导入 JSON 并建立 id 索引，组件只从这里取数据。
import type { Intertextuality, Letter, Location, MotifGraph, MotifNode, Song } from '../types'
import songsJson from './arcs/amy-elma/songs.json'
import locationsJson from './arcs/amy-elma/locations.json'
import lettersJson from './arcs/amy-elma/letters.json'
import intertextJson from './arcs/amy-elma/intertextuality.json'
import motifsJson from './arcs/amy-elma/motifs.json'

export const songs = songsJson as Song[]
export const locations = locationsJson as Location[]
/** 已按 order 排序，时间轴直接使用 */
export const letters = [...(lettersJson as Letter[])].sort((a, b) => a.order - b.order)
export const intertextualities = intertextJson as Intertextuality[]
export const motifGraph = motifsJson as MotifGraph

const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]))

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
