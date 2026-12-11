# 篇章数据目录规范（v2.0）

每个篇章一个目录：`src/data/arcs/<arcId>/`，`<arcId>` 与 `src/config/arcs.ts` 中的 `id` 一致。

```
src/data/arcs/
├── README.md
├── natsukusa/           # Part 1 · 夏草与败犬（已开放）
│   ├── songs.json       # 16 曲：Roll 01《夏草が邪魔をする》7 + Roll 02《負け犬にアンコールはいらない》9
│   ├── scenes.json      # 11 格 35mm 夏日胶片场景，含指向 Part 2~5 的 futureEcho
│   ├── intertextuality.json
│   ├── motifs.json
│   └── tourStops.ts     # 初夏胶片导览（5 站）
├── amy-elma/            # Part 2 · 时空书信（已开放）
│   ├── songs.json
│   ├── locations.json
│   ├── letters.json
│   ├── intertextuality.json
│   └── motifs.json
├── plagiarism/          # Part 3 · 盗作与创作（已开放）
│   ├── songs.json
│   ├── chapters.json    # 小说章节档案
│   ├── intertextuality.json
│   ├── motifs.json
│   └── tourStops.ts     # 卡带自白导览（5 站）
├── gentou/              # Part 4 · 幻燈画廊（已开放）
│   ├── songs.json       # 25 曲：第 1 章「夏の肖像」15 + 第 2 章「踊る動物」10
│   ├── literaryWorks.json # 14 部文学原著档案
│   ├── intertextuality.json
│   └── motifs.json
├── nininshou/           # Part 5 · 二人称（已开放）
│   ├── songs.json       # 22 曲，按四幕（act-1 ~ act-4）排列
│   ├── correspondences.json # 14 组往来书简与先生の红笔添削
│   ├── intertextuality.json
│   ├── motifs.json
│   └── tourStops.ts     # 拆信导览（6 站）
├── extras/              # Part 6 · 拾遗馆（已开放）
│   ├── songs.json       # 8 首未收录单曲，按发行日期排列；album 统一为 "extras"（显示为「拾遗单曲」）
│   ├── intertextuality.json # 12 组：文学 / 影视联动（tie_in）/ 致敬翻唱（tribute）/ 跨篇章谱系（cross_arc）
│   ├── motifs.json
│   └── tourStops.ts     # 拾遗导览（5 站）
└── <arcId>/
```

约定：

- **复用通用契约**：`songs.json` / `intertextuality.json` / `motifs.json` 沿用 `src/types/index.ts` 中的 `Song` / `Intertextuality` / `MotifGraph`，每条记录的 `arc` 字段填写本篇章 id。
- **篇章专属数据**：载体特有的结构（如 Part 3 的卡带 A/B 面、小说章节）在 `src/types/` 下新增类型文件，JSON 放在本篇章目录内。
- **ID 前缀**：建议 `<类型>-<arcId 缩写>-<序号>`，如 `song-tosaku-01`，避免与其他篇章冲突。
- **静态资源**：图片放在 `public/images/arcs/<arcId>/`，通过 `${import.meta.env.BASE_URL}images/arcs/<arcId>/...` 引用，禁止外链。
- **统一出口**：组件一律通过 `src/data/index.ts` 导入，不直接引用 JSON 路径。Part 2 沿用 v1.0 导出名（`songs` / `letters` …），Part 3 以 `plag*` 前缀导出（`plagSongs` / `plagChapters` …），Part 4 以 `gentou*` 前缀导出（`gentouSongs` / `gentouLiteraryWorks` …，曲目已并入 `allSongs`），Part 5 以 `ninin*` 前缀导出（`nininSongs` / `nininLetters` …，曲目已并入 `allSongs`），Part 1 以 `natsu*` 前缀导出（`natsuSongs` / `natsuScenes` …，曲目已并入 `allSongs` 且排在最前），Part 6 以 `extra*` 前缀导出（`extraSongs` / `extraIntertexts` …，曲目已并入 `allSongs` 且排在最后），跨篇章组件（全局播放器、氛围背景）使用 `allSongs` / `allSongById`。
- **Part 2 导览脚本** `src/data/tourStops.ts` 仍在 `src/data/` 根目录；Part 3 的导览脚本放在本篇章目录内。
- **数据体检**：`npm run validate`（`build` 前自动执行）覆盖 `natsukusa/`、`amy-elma/`、`plagiarism/`、`gentou/`、`nininshou/` 与 `extras/`。

开放一个篇章：数据就位 → `arcs.ts` 中 `status: 'available'` 并填写 `route` → 在 `App.tsx` 的篇章路由表挂载视图。
