// 篇章注册表：夜鹿宇宙的 6 大主题展厅。Home 总大厅、顶栏篇章切换胶囊、路由与氛围背景都只读这里。
//
// 新增 / 开放一个篇章：
//   1. 在 src/data/arcs/<id>/ 放入该篇章的 JSON（契约见 src/data/arcs/README.md）；
//   2. 把下方对应条目的 status 改为 'available' 并填写 route；
//   3. 在 App 的篇章路由表里挂载该篇章的视图组件。
// 各篇章数据位于 src/data/arcs/<id>/，由 src/data/index.ts 统一导出给组件（Part 3 以 plag* 前缀导出）。

export type ArcStatus = 'available' | 'in_progress' | 'coming_soon'

export interface ArcAlbum {
  titleJa: string
  titleZh: string
  year: number
  /** 'album' | 'ep' | 'single' 等 */
  kind?: string
}

export interface ArcMood {
  /** 氛围背景的三团光晕（亮色 / 深色各一套） */
  light: [string, string, string]
  dark: [string, string, string]
}

export interface ArcMeta {
  /** 与数据中的 ArcId 对齐，同时用于路由 #/arc/<id> 与数据目录 src/data/arcs/<id>/ */
  id: string
  partNumber: number
  titleJa: string
  titleZh: string
  subtitleZh: string
  albums: ArcAlbum[]
  /** 展示用年份，如 "2017–2018" / "持续更新" */
  years: string
  status: ArcStatus
  /** 可进入的篇章才有路由；未开放为 null */
  route: string | null
  accentColorLight: string
  accentColorDark: string
  moodGradient: ArcMood
  /** 展厅载体，如「2.5D 瑞典地图与木箱书信」 */
  carrierLabelZh: string
  /** 卡片 / 胶囊上的短载体标签，如「木箱书信」 */
  carrierShortZh: string
  /** 一句话展厅导语 */
  introZh: string
  /** 规划中的互动形式（预告浮层展示） */
  plannedFeaturesZh: string[]
  /** 数据目录（相对 src/data/） */
  dataDir: string
}

export const ARCS: ArcMeta[] = [
  {
    id: 'natsukusa',
    partNumber: 1,
    titleJa: '夏草と負け犬',
    titleZh: '夏草与败犬',
    subtitleZh: '被夏草挡住的视线，与不需要安可的败犬',
    albums: [
      { titleJa: '夏草が邪魔をする', titleZh: '夏草碍事', year: 2017, kind: 'mini album' },
      { titleJa: '負け犬にアンコールはいらない', titleZh: '败犬不需要安可', year: 2018, kind: 'mini album' },
    ],
    years: '2017–2018',
    status: 'available',
    route: '#/arc/natsukusa',
    // Roll 01 晴空夏青 / 暗房发光天青；光晕里掺一缕 Roll 02 的夕阳橘
    accentColorLight: '#1E88B5',
    accentColorDark: '#58C4E8',
    moodGradient: { light: ['#bfe2f2', '#f6d9c2', '#a9d6e6'], dark: ['#163a55', '#4a2c1c', '#1d3b52'] },
    carrierLabelZh: '夏日胶片放映室',
    carrierShortZh: '胶片放映室',
    introZh: '两张迷你专辑里反复出现的夏天、少年与告别，被剪成一卷卷褪色的夏日胶片。',
    plannedFeaturesZh: ['胶片帧逐格翻看歌词意象', '「夏」相关意象的放映时间轴', '与后续篇章的意象回声索引'],
    dataDir: 'arcs/natsukusa',
  },
  {
    id: 'amy-elma',
    partNumber: 2,
    titleJa: '時空の書信',
    titleZh: '时空书信',
    subtitleZh: '艾米寄出的木箱，与艾尔玛循迹而来的夏天',
    albums: [
      { titleJa: 'だから僕は音楽を辞めた', titleZh: '所以我放弃了音乐', year: 2019, kind: 'album' },
      { titleJa: 'エルマ', titleZh: '艾尔玛', year: 2019, kind: 'album' },
    ],
    years: '2019',
    status: 'available',
    route: '#/arc/amy-elma',
    accentColorLight: '#2e6f95',
    accentColorDark: '#6bc5d2',
    moodGradient: { light: ['#a9d3ee', '#f6dfb0', '#a8dcd5'], dark: ['#1f3b63', '#22405e', '#2a3558'] },
    carrierLabelZh: '2.5D 瑞典地图与木箱书信',
    carrierShortZh: '木箱书信',
    introZh: '跟随双视角的书信与日记走过瑞典的夏天，在地图、互文与圣地实景之间往返。',
    plannedFeaturesZh: ['7 站故事导览', '时空书信与双视角时间轴', '文学互文索引', '圣地巡礼与实景明信片', '逐轨考证图鉴'],
    dataDir: 'arcs/amy-elma',
  },
  {
    id: 'plagiarism',
    partNumber: 3,
    titleJa: '盗作と創作',
    titleZh: '盗作与创作',
    subtitleZh: '一个盗作者的独白，与它留在磁带背面的回声',
    albums: [
      { titleJa: '盗作', titleZh: '盗作', year: 2020, kind: 'album' },
      { titleJa: '創作', titleZh: '创作', year: 2021, kind: 'ep' },
    ],
    years: '2020–2021',
    status: 'available',
    route: '#/arc/plagiarism',
    accentColorLight: '#9e3a33',
    accentColorDark: '#d1524a',
    moodGradient: { light: ['#e3c3a4', '#d9a6a0', '#efe2c8'], dark: ['#4a1f22', '#4a3520', '#2e2224'] },
    carrierLabelZh: '双面旧卡带与小说档案',
    carrierShortZh: '双面旧卡带',
    introZh: 'A 面是盗作者的自白，B 面是被借来的旋律与文本——翻面重听，追查每一处「盗作」的出处。',
    plannedFeaturesZh: ['A / B 双面卡带翻面与时代刻度', '文库本小说章节档案', '古典乐致敬与文学原型证物', '卡带自白 5 站导览'],
    dataDir: 'arcs/plagiarism',
  },
  {
    id: 'gentou',
    partNumber: 4,
    titleJa: '幻燈',
    titleZh: '幻燈画廊',
    subtitleZh: '每一首歌，都是一幅被投在墙上的画',
    albums: [{ titleJa: '幻燈', titleZh: '幻灯', year: 2023, kind: 'album' }],
    years: '2023',
    status: 'available',
    route: '#/arc/gentou',
    accentColorLight: '#a8823a',
    accentColorDark: '#e3c27a',
    moodGradient: { light: ['#f3e6c4', '#e9d9b8', '#d8e0e6'], dark: ['#3d3423', '#2e2a20', '#2a3140'] },
    carrierLabelZh: '沉浸式线上美术馆',
    carrierShortZh: '线上美术馆',
    introZh: '把画集与音乐并置成一座可以漫步的展厅，在画框之间听见歌。',
    plannedFeaturesZh: ['逐幅画作的展签与歌曲对照', '可漫步的展厅动线', '画面意象与歌词的细读批注'],
    dataDir: 'arcs/gentou',
  },
  {
    id: 'nininshou',
    partNumber: 5,
    titleJa: '二人称',
    titleZh: '二人称',
    subtitleZh: '写给「你」的信，与先生的朱红添削',
    albums: [{ titleJa: '二人称', titleZh: '二人称', year: 2026, kind: 'album' }],
    years: '2026',
    status: 'available',
    route: '#/arc/nininshou',
    accentColorLight: '#b5453a',
    accentColorDark: '#e07a6c',
    moodGradient: { light: ['#f2cfc6', '#f5e8d6', '#e6d3d0'], dark: ['#4a2023', '#3a2a26', '#30242e'] },
    carrierLabelZh: '可拆封邮筒与原稿纸批注',
    carrierShortZh: '邮筒与原稿纸',
    introZh: '一叠往来书简与日式原稿纸：读少年寄出的诗稿，再打开先生的红笔添削，追问信封背后那个人究竟是谁。',
    plannedFeaturesZh: ['14 封可拆封书简与原稿纸阅读器', '先生の红笔添削开关', '文学引用与跨篇章回响', '拆信导览 6 站'],
    dataDir: 'arcs/nininshou',
  },
  {
    id: 'extras',
    partNumber: 6,
    titleJa: '拾遺館',
    titleZh: '拾遗馆',
    subtitleZh: '没有收进专辑的歌，和与影像相遇的那些瞬间',
    albums: [],
    years: '持续更新',
    status: 'available',
    route: '#/arc/extras',
    accentColorLight: '#3f4a5a',
    accentColorDark: '#b9c4d4',
    moodGradient: { light: ['#d9dee6', '#ece9e2', '#cfd8e2'], dark: ['#1c222c', '#262a33', '#1a2430'] },
    carrierLabelZh: '7 寸黑胶单曲架与试听唱机',
    carrierShortZh: '黑胶试听台',
    introZh: '一间极简独立唱片行：从单曲架上抽出 7 寸黑胶，放上唱机落针试听，再翻开内页读它与影像、前辈和其他篇章的相遇。',
    plannedFeaturesZh: ['8 张 7 寸单曲封套与落针唱机', '影视联动签与致敬出处卡片', '发行年表与跨篇章意象星图', '拾遗导览 5 站'],
    dataDir: 'arcs/extras',
  },
]

export const arcById = new Map(ARCS.map((a) => [a.id, a]))

/** 默认篇章：v1.0 旧链接（#/letters 等）重定向到这里 */
export const DEFAULT_ARC_ID = 'amy-elma'

export const partLabel = (a: ArcMeta) => `PART ${String(a.partNumber).padStart(2, '0')}`

export const STATUS_LABEL_ZH: Record<ArcStatus, string> = {
  available: '可探索',
  in_progress: '策展制作中',
  coming_soon: '敬请期待',
}
