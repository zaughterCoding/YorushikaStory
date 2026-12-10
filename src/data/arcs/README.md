# 篇章数据目录规范（v2.0）

每个篇章一个目录：`src/data/arcs/<arcId>/`，`<arcId>` 与 `src/config/arcs.ts` 中的 `id` 一致。

```
src/data/arcs/
├── README.md
├── amy-elma/            # Part 2 · 时空书信（已开放）
│   ├── songs.json
│   ├── locations.json
│   ├── letters.json
│   ├── intertextuality.json
│   └── motifs.json
├── plagiarism/          # Part 3 · 盗作与创作（策展制作中）
│   ├── songs.json
│   ├── motifs.json
│   ├── intertextuality.json
│   └── ...              # 篇章专属数据，如 chapters.json（小说档案）
└── <arcId>/
```

约定：

- **复用通用契约**：`songs.json` / `intertextuality.json` / `motifs.json` 沿用 `src/types/index.ts` 中的 `Song` / `Intertextuality` / `MotifGraph`，每条记录的 `arc` 字段填写本篇章 id。
- **篇章专属数据**：载体特有的结构（如 Part 3 的卡带 A/B 面、小说章节）在 `src/types/` 下新增类型文件，JSON 放在本篇章目录内。
- **ID 前缀**：建议 `<类型>-<arcId 缩写>-<序号>`，如 `song-tosaku-01`，避免与其他篇章冲突。
- **静态资源**：图片放在 `public/images/arcs/<arcId>/`，通过 `${import.meta.env.BASE_URL}images/arcs/<arcId>/...` 引用，禁止外链。
- **Part 2（amy-elma）**：数据位于 `arcs/amy-elma/`，组件一律通过 `src/data/index.ts` 导入，不直接引用 JSON 路径；导览脚本 `src/data/tourStops.ts` 为 TS 模块，仍在 `src/data/` 根目录。

开放一个篇章：数据就位 → `arcs.ts` 中 `status: 'available'` 并填写 `route` → 在 `App.tsx` 的篇章路由表挂载视图。
