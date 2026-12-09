// 故事导览脚本：从 5 个 JSON 中串出 7 个剧情高光节点，按书信时间顺序排列，覆盖「启程 → 告别 → 追寻 → 闭环」。
// 每站引用的 letterId / locationId / songId / intertextId 均须真实存在：
// `npm run validate` 会检查本文件中的引用（含「曲目出自该书信」「地点属于该曲取景地」两项一致性）。
import type { Perspective } from '../types'

export interface TourStop {
  id: string
  /** 视角标签：决定卡片主色与「艾米视角 / 艾尔玛视角」 */
  perspective: Perspective
  /** 短标题（一幕的名字） */
  title: string
  /** 导游口吻的解说，2~3 句，不堆砌术语 */
  narration: string
  /** 叙事光标：时间轴与书信跳到这一封 */
  letterId: string
  /** 镜头飞往的圣地（可与书信本身的地点不同） */
  locationId: string
  /** 这一幕的曲目：「播放这一幕的曲目」播放它 */
  songId: string
  /** 折叠抽屉里的文学与互文彩蛋（可选） */
  intertextId?: string
}

export const tourStops: TourStop[] = [
  {
    id: 'tour-01',
    perspective: 'amy',
    title: '启程与告别',
    narration:
      '2019 年春，青年艾米退掉日本关町的公寓，带着吉他飞往瑞典——他已经决定放弃音乐。这趟旅行的起点和终点，都落在斯德哥尔摩老城的石板路上。',
    letterId: 'letter-amy-01',
    locationId: 'loc-stockholm-gamla-stan',
    songId: 'song-daka-13',
    intertextId: 'inter-13',
  },
  {
    id: 'tour-02',
    perspective: 'amy',
    title: '隆德教堂的雨声',
    narration:
      '五月的隆德下起了雨，艾米躲进诸圣教堂的门廊，录下了雨声和自己的木吉他。这段没有歌词的《5/6》，是他在信里第一次向艾尔玛袒露心事。',
    letterId: 'letter-amy-02',
    locationId: 'loc-lund-allhelgonakyrkan',
    songId: 'song-daka-10',
    intertextId: 'inter-15',
  },
  {
    id: 'tour-03',
    perspective: 'amy',
    title: '蓝色的孤独与焦躁',
    narration:
      '八月的斯德哥尔摩，冷冷的月光照着城里最小的雕像「铁男孩」。艾米在这里彻底爆发：对梦想、对自己、对整个世界的厌倦，全都写进了《八月、某、月光》。',
    letterId: 'letter-amy-06',
    locationId: 'loc-stockholm-jarnpojken',
    songId: 'song-daka-03',
    intertextId: 'inter-16',
  },
  {
    id: 'tour-04',
    perspective: 'amy',
    title: '维斯比与放弃音乐',
    narration:
      '夏天走到尽头，艾米把一路写下的信、歌和照片封进木箱，寄给艾尔玛。镜头停在终曲的取景地之一——维斯比古城墙：「放弃音乐」这件事本身，成了他献给她的最后一首歌。',
    letterId: 'letter-amy-08',
    locationId: 'loc-visby-ringmuren',
    songId: 'song-daka-14',
    intertextId: 'inter-10',
  },
  {
    id: 'tour-05',
    perspective: 'elma',
    title: '艾尔玛的列车与卡布奇诺',
    narration:
      '一年后，艾尔玛收到了那只木箱。她循着照片坐上开往瑞典的列车，在维斯比的雨天走进咖啡馆，点了一杯卡布奇诺——就像艾米当年在同一座广场喝着廉价咖啡那样。',
    letterId: 'letter-elma-02',
    locationId: 'loc-visby-st-karin',
    songId: 'song-elma-04',
    intertextId: 'inter-03',
  },
  {
    id: 'tour-06',
    perspective: 'elma',
    title: '失控的思念与空洞',
    narration:
      '在法罗岛荒凉的海岸，狂风吹过一根根海蚀柱。一路努力保持平静的艾尔玛终于撑不住了：艾米不在之后，胸口那个洞再也填不满。',
    letterId: 'letter-elma-06',
    locationId: 'loc-faro-langhammars',
    songId: 'song-elma-09',
    intertextId: 'inter-07',
  },
  {
    id: 'tour-07',
    perspective: 'elma',
    title: '沉入海底的鹦鹉螺号',
    narration:
      '旅途的最后，艾尔玛站在隆德车站前的广场，向艾米告别。终曲借用凡尔纳笔下的鹦鹉螺号，让他永远沉睡在夏天的海里；两张专辑的书信与音乐，也在这里合成一个圆。',
    letterId: 'letter-elma-08',
    locationId: 'loc-lund-bantorget',
    songId: 'song-elma-14',
    intertextId: 'inter-11',
  },
]
