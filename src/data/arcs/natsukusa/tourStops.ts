// Part 1 · 初夏胶片导览（5 站）：从两卷胶片里挑出 5 帧最具代表性的画面，约 2 分钟感受夜鹿初期的透明与叛逆。
// 每站都带一枚指向 Part 2~5 的伏笔；所有 id 均由 scripts/validate-data.mjs 校验。
export interface NatsuTourStop {
  id: string
  /** 站名 */
  titleZh: string
  /** 小字眉题，如「Roll 01 · 03A」 */
  kickerZh: string
  /** 本站放映的胶片帧（曲目） */
  songId: string
  /** 本站的夏日切片（须包含该曲目） */
  sceneId: string
  /** 本站附带的考据条目（可选，须引用该曲目） */
  intertextId?: string
  /** 导览旁白（2–3 句） */
  narrationZh: string
}

export const natsuTourStops: NatsuTourStop[] = [
  {
    id: 'tour-natsukusa-01',
    titleZh: '越轻快，越难过',
    kickerZh: 'Roll 01 · 03A · 原初之夏',
    songId: 'song-natsukusa-03',
    sceneId: 'scene-p1-02',
    intertextId: 'inter-p1-05',
    narrationZh:
      '夜鹿的故事从一个过曝的夏天开始。《言って。》用清脆的木吉他和拍手声包住一场没能好好说出口的告别——这种「越明亮越悲伤」的反差，会成为之后每一张专辑的底色。',
  },
  {
    id: 'tour-natsukusa-02',
    titleZh: '鞋底绽放的烟火',
    kickerZh: 'Roll 01 · 06A · 夏夜',
    songId: 'song-natsukusa-06',
    sceneId: 'scene-p1-04',
    intertextId: 'inter-p1-01',
    narrationZh:
      '天色暗下来，镜头落到夏夜的路面。《靴の花火》借来宫泽贤治《银河铁道之夜》的星祭，让烟火在鞋底一闪即逝。六年后，这首歌会被重新编曲，挂进 Part 4 的幻灯画廊。',
  },
  {
    id: 'tour-natsukusa-03',
    titleZh: '把缺席的人想成云边的幽灵',
    kickerZh: 'Roll 01 · 07A · 夏末',
    songId: 'song-natsukusa-07',
    sceneId: 'scene-p1-05',
    intertextId: 'inter-p1-04',
    narrationZh:
      '第一卷在高远的夏云下收尾。没有痛哭，只是抬头，把思念的人想成身旁透明的幽灵。「夏日里的逝者残影」从这里萌芽，一路长到 Part 3 的终曲《花に亡霊》。',
  },
  {
    id: 'tour-natsukusa-04',
    titleZh: '黄昏教室里的质问',
    kickerZh: 'Roll 02 · 11A · 反叛',
    songId: 'song-makeinu-04',
    sceneId: 'scene-p1-08',
    intertextId: 'inter-p1-03',
    narrationZh:
      '换上第二卷，色调转向粗粝的暗红。少年在空教室里向「先生」连连发问，刺破大人世界的敷衍。八年后，这位「先生」会在 Part 5《二人称》里拥有姓名与回信。',
  },
  {
    id: 'tour-natsukusa-05',
    titleZh: '把所有晴天都留给你',
    kickerZh: 'Roll 02 · 14A · 盛夏顶点',
    songId: 'song-makeinu-07',
    sceneId: 'scene-p1-10',
    intertextId: 'inter-p1-06',
    narrationZh:
      '整卷胶片最亮的一帧：海风、鸟居、巴士站牌与雨晴海岸的天光。《ただ君に晴れ》把最澄澈的祝愿留给记忆里的那个人——导览到此结束，剩下的帧，留给你自己放映。',
  },
]
