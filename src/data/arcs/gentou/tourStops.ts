// Part 4 · 策展人导览（6 站）：沿画集动线串起第 1 章「夏の肖像」的文学画框与第 2 章「踊る動物」的十夜梦境。
// 所有 id 均由 scripts/validate-data.mjs 校验。
export interface GentouTourStop {
  id: string
  /** 站名 */
  titleZh: string
  /** 小字眉题，如「第 1 章 · 序幕」 */
  kickerZh: string
  /** 本站聚焦的画作 */
  songId: string
  /** 同站并置的另一幅画（可选） */
  alsoSongIds?: string[]
  /** 折叠的文学彩蛋（可选） */
  literaryWorkId?: string
  intertextId?: string
  /** 策展人解说（2–3 句） */
  narrationZh: string
}

export const gentouTourStops: GentouTourStop[] = [
  {
    id: 'tour-gentou-01',
    titleZh: '序幕：一张盛夏的玻璃画片',
    kickerZh: '第 1 章 · 序幕',
    songId: 'song-gentou-01',
    intertextId: 'inter-gentou-15',
    narrationZh:
      '欢迎来到幻燈画廊。《幻燈》是一本可以聆听的画集：每一首歌都像一张玻璃画片，被幻灯机投在暗室的墙上。我们从同名的《夏の肖像》开始——先看光，再听歌。',
  },
  {
    id: 'tour-gentou-02',
    titleZh: '风与海：两次出发',
    kickerZh: '第 1 章 · 远行',
    songId: 'song-gentou-09',
    alsoSongIds: ['song-gentou-11'],
    literaryWorkId: 'lit-gentou-07',
    intertextId: 'inter-gentou-07',
    narrationZh:
      '第 1 章的许多画框都来自书页。《又三郎》借宫泽贤治笔下来去如风的少年，呼唤一场吹散日常的狂风；隔几幅画，《老人と海》则把目光投向海明威的远海。一个向上，一个向远，都是出发。',
  },
  {
    id: 'tour-gentou-03',
    titleZh: '金箔剥落：遗忘的温柔',
    kickerZh: '第 1 章 · 记忆',
    songId: 'song-gentou-14',
    literaryWorkId: 'lit-gentou-12',
    intertextId: 'inter-gentou-12',
    narrationZh:
      '《左右盲》与王尔德的《快乐王子》并置：燕子把王子身上的金箔一片片衔走，正像时间一点点带走关于某个人的细节。画面里只剩下光块与影子——轮廓还在，细节已经模糊。',
  },
  {
    id: 'tour-gentou-04',
    titleZh: '迷宫与花束：第 1 章的收束',
    kickerZh: '第 1 章 · 终曲',
    songId: 'song-gentou-15',
    literaryWorkId: 'lit-gentou-13',
    intertextId: 'inter-gentou-13',
    narrationZh:
      '第 1 章最后一幅是《アルジャーノン》。丹尼尔·凯斯笔下的小白鼠在迷宫里穿行，画框中央开着一朵花。紧接《左右盲》的遗忘之后，这首歌温和地接住了改变与失去。',
  },
  {
    id: 'tour-gentou-05',
    titleZh: '熄灯入梦：从火光到第一夜',
    kickerZh: '第 2 章 · 入梦',
    songId: 'song-gentou-16',
    alsoSongIds: ['song-gentou-07'],
    literaryWorkId: 'lit-gentou-14',
    intertextId: 'inter-gentou-14',
    narrationZh:
      '《451》里燃烧的书页是第 1 章最炽热的火光；火光熄灭，暗室里只剩一盏幻灯。第 2 章「踊る動物」以夏目漱石《梦十夜》为骨架，由《第一夜》唱出百年等待的约定，此后九夜都交给纯音乐与动物的画卷。',
  },
  {
    id: 'tour-gentou-06',
    titleZh: '动物们的谢幕',
    kickerZh: '落幕 · 动物狂欢',
    songId: 'song-gentou-25',
    alsoSongIds: ['song-gentou-03'],
    literaryWorkId: 'lit-gentou-02',
    intertextId: 'inter-gentou-02',
    narrationZh:
      '最后一站回望整座画廊里的动物：第 1 章《ブレーメン》中结伴出走、一路高歌的不来梅乐手，第 2 章十夜梦境里起舞的动物。《第十夜》让光影在墙上慢慢淡去——灯亮了，梦醒了，欢迎随时回来漫步。',
  },
]
