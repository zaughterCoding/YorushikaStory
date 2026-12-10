// Part 3 · 卡带自白导览（5 站）：用小说章节 + 曲目 + 互文证物串起《盗作》《創作》的主线，
// 让没读过附属小说的访客约 2 分钟读懂剧情。所有 id 均由 scripts/validate-data.mjs 校验。
import type { TapeSide } from '../../../types'

export interface PlagTourStop {
  id: string
  side: TapeSide
  /** 站名 */
  titleZh: string
  /** 小字眉题，如「Side A · 自白」 */
  kickerZh: string
  chapterId: string
  songId: string
  intertextId?: string
  /** 导览旁白（2–3 句） */
  narrationZh: string
}

export const plagTourStops: PlagTourStop[] = [
  {
    id: 'tour-plag-01',
    side: 'A',
    titleZh: '音乐小偷的自白',
    kickerZh: 'Side A · 序幕',
    chapterId: 'chap-plag-01',
    songId: 'song-tousaku-09',
    intertextId: 'inter-plag-12',
    narrationZh:
      '按下播放键：一位功成名就的音乐人在采访中坦白，自己的畅销曲全是偷来的旋律。整张《盗作》就是他的自白录音——从这里倒带，他要讲完自己为何走到这一步。',
  },
  {
    id: 'tour-plag-02',
    side: 'A',
    titleZh: '与妻子的夏天与丧失',
    kickerZh: 'Side A · 丧失',
    chapterId: 'chap-plag-05',
    songId: 'song-tousaku-07',
    intertextId: 'inter-plag-14',
    narrationZh:
      '他曾因音乐与妻子重逢，过上短暂安稳的日子；妻子病逝后，胸口只剩一个填不满的洞。《花人局》《花に亡霊》《嘘月》三首歌，一路追着这份丧失走到卡带的最后。',
  },
  {
    id: 'tour-plag-03',
    side: 'A',
    titleZh: '思想犯与仰慕他的少年',
    kickerZh: 'Side A · 朱夏期',
    chapterId: 'chap-plag-08',
    songId: 'song-tousaku-10',
    intertextId: 'inter-plag-04',
    narrationZh:
      '靠盗作登上巅峰后，他憎恶为赝品落泪的听众，自认是背离世俗道德的「思想犯」。这时一个十岁少年常来工作室——他从那卷录着偷来旋律的旧卡带里，听见了无法伪造的悲伤。',
  },
  {
    id: 'tour-plag-04',
    side: 'A',
    titleZh: '盗作与月光的崩塌',
    kickerZh: 'Side A · 审判',
    chapterId: 'chap-plag-09',
    songId: 'song-tousaku-01',
    intertextId: 'inter-plag-01',
    narrationZh:
      '时间线回到开篇的采访：他亲手公开全部抄袭真相，让舆论吞没自己。贝多芬《月光》的动机被直接嵌进标题曲——「偷窃」不只是歌词设定，而是真实发生在耳朵里的罪证。',
  },
  {
    id: 'tour-plag-05',
    side: 'B',
    titleZh: '翻面 Side B：春泥棒与创作的余韵',
    kickerZh: 'Side B · 余韵',
    chapterId: 'chap-plag-11',
    songId: 'song-sousaku-02',
    intertextId: 'inter-plag-11',
    narrationZh:
      '把卡带翻到 B 面《創作》：「小偷」不再是罪人，而是吹散樱花的春风。《春泥棒》把盛夏的亡灵送进春天，让丧失在季节流转里得到温柔的释怀——这是盗作者留在磁带背面的回声。',
  },
]
