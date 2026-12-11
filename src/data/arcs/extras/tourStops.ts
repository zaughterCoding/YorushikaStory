// Part 6 · 拾遗导览（5 站）：从单曲架上抽出 5 张最具代表性的拾遗单曲，按发行顺序约 2 分钟听完夜鹿专辑之外的另一条暗线。
// 所有 id 均由 scripts/validate-data.mjs 校验：songId 须存在，intertextId 须引用该曲目。
export interface ExtrasTourStop {
  id: string
  /** 站名 */
  titleZh: string
  /** 小字眉题，如「YE-01 · 2019 · 致敬翻唱」 */
  kickerZh: string
  /** 本站放上唱机的单曲 */
  songId: string
  /** 本站附带的考据条目（可选，须引用该曲目） */
  intertextId?: string
  /** 导览旁白（2–3 句） */
  narrationZh: string
}

export const extrasTourStops: ExtrasTourStop[] = [
  {
    id: 'tour-extras-01',
    titleZh: '借来前辈的夜色',
    kickerZh: 'YE-01 · 2019 · 致敬翻唱',
    songId: 'song-extra-01',
    intertextId: 'inter-extra-06',
    narrationZh:
      '第一张从架上抽出的，是一首别人的歌。为井上阳水致敬合辑翻唱的《Make-up Shadow》，被抽走了昭和的浓稠暖调，换上冷冽留白的吉他与 suis 克制的声线——夜鹿第一次证明，翻唱也可以整个染上自己的夜色。',
  },
  {
    id: 'tour-extras-02',
    titleZh: '把太宰治的斜阳搬进教室',
    kickerZh: 'YE-03 · 2023 · 动画联动',
    songId: 'song-extra-03',
    intertextId: 'inter-extra-01',
    narrationZh:
      '《斜陽》借了太宰治的书名，却把战后没落的沉重剥掉，只留下黄昏那一点令人晕眩的光，斜斜洒进放学后的教室。即便是为动画写的联动单曲，夜鹿也没有放下手里的那本书。',
  },
  {
    id: 'tour-extras-03',
    titleZh: '三年后，斜阳染成了茜色',
    kickerZh: 'YE-06 · 2026 · 剧场版主题曲',
    songId: 'song-extra-06',
    intertextId: 'inter-extra-02',
    narrationZh:
      '同一部作品，三年后的剧场版。《茜》把《斜陽》里尚在试探的午后光色，沉淀成满天坦率的晚霞——两首都没有收进专辑，却在单曲架上自然拼成一组黄昏双部曲。',
  },
  {
    id: 'tour-extras-04',
    titleZh: '一触即破的谎言泡沫',
    kickerZh: 'YE-07 · 2026 · 动画联动',
    songId: 'song-extra-07',
    intertextId: 'inter-extra-10',
    narrationZh:
      '《二人称》之后的第一首新单曲，以「同语反复」为骨架，把欺诈博弈里层层嵌套的试探比作水面的泡沫。它也接上了一条贯穿全馆的谎言谱系：Part 3《嘘月》的温柔，Part 5《へび》的隐瞒。',
  },
  {
    id: 'tour-extras-05',
    titleZh: '终于穿过了那片云',
    kickerZh: 'YE-08 · 2026 · 最新单曲',
    songId: 'song-extra-08',
    intertextId: 'inter-extra-11',
    narrationZh:
      '最后一张，是单曲架上最新的一枚。从 2017 年《雲と幽霊》里静静仰望的白云，到这一次迎着风直接穿云而过——导览到此结束，唱针留给你自己落下。',
  },
]
