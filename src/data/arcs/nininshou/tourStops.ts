// Part 5 · 拆信导览（6 站）：沿四幕顺序拆开 6 封最具代表性的往来书简，约 3 分钟走完少年与先生的书简悬疑。
// 所有 id 均由 scripts/validate-data.mjs 校验。
export interface NininTourStop {
  id: string
  /** 站名 */
  titleZh: string
  /** 小字眉题，如「第一幕 · 初次投递」 */
  kickerZh: string
  /** 本站拆开的书简 */
  letterId: string
  /** 本站播放的曲目（须属于该书简） */
  songId: string
  /** 本站附带的考据条目（可选） */
  intertextId?: string
  /** 导览旁白（2–3 句） */
  narrationZh: string
}

export const nininTourStops: NininTourStop[] = [
  {
    id: 'tour-nininshou-01',
    titleZh: '清晨，信箱里的第一封信',
    kickerZh: '第一幕 · 初次投递',
    letterId: 'env-nininshou-01',
    songId: 'song-nininshou-01',
    intertextId: 'inter-nininshou-01',
    narrationZh:
      '《二人称》由一叠往来书简写成：少年寄出诗稿，素未谋面的「先生」用红笔回信。我们从全专的开篇纯音乐开始——清晨打开信箱的那一刻。每一站都可以「偷看」先生的红笔批注。',
  },
  {
    id: 'tour-nininshou-02',
    titleZh: '春天的诗，被读成了夏天',
    kickerZh: '第一幕 · 季节的温差',
    letterId: 'env-nininshou-02',
    songId: 'song-nininshou-03',
    intertextId: 'inter-nininshou-03',
    narrationZh:
      '少年写下春花喧嚣，先生却在回信里把它读成「迎接夏天的喜悦」。这处看似不经意的季节错位，是两人默契里的第一道细小裂隙——请记住它，它会在第三幕再次回响。',
  },
  {
    id: 'tour-nininshou-03',
    titleZh: '引用：借他人之语照见自己',
    kickerZh: '第二幕 · 引用的技艺',
    letterId: 'env-nininshou-07',
    songId: 'song-nininshou-10',
    intertextId: 'inter-nininshou-07',
    narrationZh:
      '少年开始大量借用近代文学的意象，《修羅》便化用了宫泽贤治的《春与修罗》。先生在这封回信里点出全作的核心命题：引用是学会开口的必经之路，但镜子里的脸终究要由自己认领。',
  },
  {
    id: 'tour-nininshou-04',
    titleZh: '信封背后的异样',
    kickerZh: '第三幕 · 蜕皮与低鸣',
    letterId: 'env-nininshou-10',
    songId: 'song-nininshou-15',
    intertextId: 'inter-nininshou-12',
    narrationZh:
      '第三幕骤然转暗。少年注意到往来信件中寄出地址与时间的错位，以及疑似被人动过手脚的痕迹。《へび》与《うめき》把天真信任剥落时的清醒与窒息，压成了暗夜里的低鸣。',
  },
  {
    id: 'tour-nininshou-05',
    titleZh: '「先生，你究竟是怎样的人？」',
    kickerZh: '第三幕 · 终极质问',
    letterId: 'env-nininshou-12',
    songId: 'song-nininshou-18',
    intertextId: 'inter-nininshou-13',
    narrationZh:
      '书简悬疑的最高潮：少年抛开所有委婉，向信封彼端直接发问。早期名曲《ヒッチコック》的连环质问在此与少年的心境重合；这一次，先生的红笔不再批改诗句，而是写下坦白。',
  },
  {
    id: 'tour-nininshou-06',
    titleZh: '握紧船桨，向海而去',
    kickerZh: '第四幕 · 终章',
    letterId: 'env-nininshou-14',
    songId: 'song-nininshou-21',
    intertextId: 'inter-nininshou-16',
    narrationZh:
      '最后一封信里，没有借来的诗句，只有少年用自己的声音写下的《櫂》。先生只回了一句送别。故事从清晨的信箱出发，最终驶向《海へ》的想象力之海——也与 Part 2 的《ノーチラス》遥遥相望。',
  },
]
