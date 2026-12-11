// 跨时代重录曲目：同一首歌在不同展厅（不同年份 / 不同载体）各有一版，供 A/B 时空对照试听。
import { allSongById, type AnySong } from './index'

export interface RerecordingVersion {
  songId: string
  year: number
  /** 收录载体（中文短名） */
  albumZh: string
  /** 风格标签 */
  tagZh: string
}

export interface RerecordingPair {
  id: string
  titleJa: string
  titleZh: string
  spanZh: string
  curatorialNoteZh: string
  a: RerecordingVersion
  b: RerecordingVersion
}

export const RERECORDING_PAIRS: RerecordingPair[] = [
  {
    id: 'kutsu-no-hanabi',
    titleJa: '靴の花火',
    titleZh: '鞋底的烟火',
    spanZh: '跨越 6 年 · 2017 → 2023',
    curatorialNoteZh:
      '2017 年的初版是少年在夏夜里奔跑的吉他噪音，烟火只为自己燃烧；2023 年收入画集《幻燈》时，它被重新编排成一页安静的插图——同一场烟火，从「身在其中」退到「回望成画」，像宫泽贤治童话里一帧缓缓投下的幻灯。',
    a: { songId: 'song-natsukusa-06', year: 2017, albumZh: '《夏草が邪魔をする》', tagZh: '初版 · 青春疾走摇滚' },
    b: { songId: 'song-gentou-10', year: 2023, albumZh: '《幻燈》画集限定', tagZh: '重录 · 宫泽贤治式画集叙事' },
  },
  {
    id: 'bakudanma',
    titleJa: '爆弾魔',
    titleZh: '爆弹魔',
    spanZh: '跨越 2 年 · 2018 → 2020',
    curatorialNoteZh:
      '初版里的炸弹是少年无处安放的破坏冲动，鼓点莽撞、嗓音发烫；到了《盗作》，它被「音乐盗贼」重新认领——编曲更冷、更利，引信从青春的烦闷换成对创作本身的挑衅。',
    a: { songId: 'song-makeinu-03', year: 2018, albumZh: '《負け犬にアンコールはいらない》', tagZh: '初版 · 少年破坏冲动' },
    b: { songId: 'song-tousaku-04', year: 2020, albumZh: '《盗作》', tagZh: '重录 · 音乐盗贼的冷冽狂气' },
  },
  {
    id: 'hitchcock',
    titleJa: 'ヒッチコック',
    titleZh: '希区柯克',
    spanZh: '跨越 8 年 · 2018 → 2026',
    curatorialNoteZh:
      '2018 年，这是教室里一个对未来茫然的学生向老师抛出的问题；八年后在《二人称》的师生往来书信中重录，同一串提问被放回信纸之间，成了整部书简悬疑的引爆点——提问者与被问者，终于在时间两端对上了视线。',
    a: { songId: 'song-makeinu-04', year: 2018, albumZh: '《負け犬にアンコールはいらない》', tagZh: '初版 · 教室里的迷茫发问' },
    b: { songId: 'song-nininshou-18', year: 2026, albumZh: '《二人称》', tagZh: '重录 · 师生文通的悬疑核爆点' },
  },
]

export type RerecordingSide = 'A' | 'B'

export interface RerecordingMatch {
  pair: RerecordingPair
  side: RerecordingSide
  current: RerecordingVersion
  counterpart: RerecordingVersion
}

export function findRerecording(songId: string | null | undefined): RerecordingMatch | null {
  if (!songId) return null
  for (const pair of RERECORDING_PAIRS) {
    if (pair.a.songId === songId) return { pair, side: 'A', current: pair.a, counterpart: pair.b }
    if (pair.b.songId === songId) return { pair, side: 'B', current: pair.b, counterpart: pair.a }
  }
  return null
}

export const rerecordingSong = (v: RerecordingVersion): AnySong | undefined => allSongById.get(v.songId)
