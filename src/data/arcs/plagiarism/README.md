# Part 3 · 盗作与创作（已开放 · `#/arc/plagiarism`）

收录：《盗作》（2020，Side A 14 曲）、《創作》（2021 EP，Side B 5 曲）。载体：双面旧卡带与小说档案。

| 文件 | 内容 |
|---|---|
| `songs.json` | 19 曲（`song-tousaku-*` / `song-sousaku-*`），含卡带面 `side`、叙述视角 `perspective`（`thief` / `narrator`）、关联章节 `chapterIds` |
| `chapters.json` | 12 条小说章节与双面独白档案（`chap-plag-*`），`echoChapterIds` 为双向呼应 |
| `intertextuality.json` | 16 组互文（`inter-plag-*`），`type`：`classical_homage` / `literature` / `both` / `song_echo`；`arc: "cross-arc"` 的条目引用 Part 2 曲目（`song-elma-*` / `song-daka-*`） |
| `motifs.json` | 16 个意象节点 + 33 条连线（意象↔意象 / 意象↔曲目） |
| `tourStops.ts` | 卡带自白导览 5 站（`chapterId` / `songId` / `intertextId`），由 `validate-data.mjs` 校验 |

与 Part 2 的差异：曲目多了 `side`、`chapterIds`、`relatedSongIds`（单向呼应），视角为 `thief` / `narrator`（章节另有 `boy`）。类型见 `src/types/plagiarism.ts`；互文 `type` 新增 `classical_homage`（配合 `classicalMusic` 字段），`both` 沿用 Part 2 语义 = 曲目互文 + 文学原型。`scripts/validate-data.mjs` 已覆盖本目录。
