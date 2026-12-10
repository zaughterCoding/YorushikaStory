# Part 3 歌词切片核对清单

`intertextuality.json` 中共 22 处歌词切片标记为 `"lyricVerified": false`，界面上显示「待校对」小标。纯音乐引用（`lyricJa` 为空）不在此列；跨篇章引用的 Part 2 曲目（`song-daka-*` / `song-elma-*`）也在本表中。

校准步骤（每一行）：

1. 打开 `src/data/arcs/plagiarism/intertextuality.json`，按「JSON 位置」找到该条引用；
2. 对照官方歌词本修正 `lyricJa`，并同步修正中文译文 `lyricZh`；
3. 删除该条的 `lyricVerified` 字段（或改为 `true`），「待校对」小标随即消失；
4. 如需秒级定位，再填回 `timestampSec`（目前统一为 `null`）。

`npm run validate` 的 Info 区会显示剩余待校对数量。

| 完成 | 互文 id | 引用序号 | 曲目 id | 曲名 | JSON 位置 |
|---|---|---|---|---|---|
| - [ ] | `inter-plag-01` | 0 | `song-tousaku-09` | 盗作 | `[0].references[0]` |
| - [ ] | `inter-plag-04` | 0 | `song-tousaku-10` | 思想犯 | `[3].references[0]` |
| - [ ] | `inter-plag-05` | 0 | `song-tousaku-06` | レプリカント | `[4].references[0]` |
| - [ ] | `inter-plag-06` | 0 | `song-tousaku-09` | 盗作 | `[5].references[0]` |
| - [ ] | `inter-plag-06` | 1 | `song-tousaku-02` | 昼鳶 | `[5].references[1]` |
| - [ ] | `inter-plag-07` | 0 | `song-tousaku-03` | 春ひさぎ | `[6].references[0]` |
| - [ ] | `inter-plag-08` | 0 | `song-tousaku-04` | 爆弾魔 | `[7].references[0]` |
| - [ ] | `inter-plag-08` | 1 | `song-tousaku-11` | 逃亡 | `[7].references[1]` |
| - [ ] | `inter-plag-09` | 0 | `song-tousaku-13` | 夜行 | `[8].references[0]` |
| - [ ] | `inter-plag-10` | 0 | `song-sousaku-04` | 風を食む | `[9].references[0]` |
| - [ ] | `inter-plag-11` | 0 | `song-tousaku-14` | 花に亡霊 | `[10].references[0]` |
| - [ ] | `inter-plag-11` | 1 | `song-sousaku-02` | 春泥棒 | `[10].references[1]` |
| - [ ] | `inter-plag-12` | 1 | `song-tousaku-09` | 盗作 | `[11].references[1]` |
| - [ ] | `inter-plag-13` | 0 | `song-tousaku-02` | 昼鳶 | `[12].references[0]` |
| - [ ] | `inter-plag-13` | 1 | `song-sousaku-01` | 強盗と花束 | `[12].references[1]` |
| - [ ] | `inter-plag-14` | 0 | `song-tousaku-07` | 花人局 | `[13].references[0]` |
| - [ ] | `inter-plag-14` | 1 | `song-tousaku-14` | 花に亡霊 | `[13].references[1]` |
| - [ ] | `inter-plag-14` | 2 | `song-sousaku-05` | 嘘月 | `[13].references[2]` |
| - [ ] | `inter-plag-15` | 0 | `song-tousaku-09` | 盗作 | `[14].references[0]` |
| - [ ] | `inter-plag-15` | 1 | `song-elma-09` | 心に穴が空いた | `[14].references[1]` |
| - [ ] | `inter-plag-16` | 0 | `song-tousaku-06` | レプリカント | `[15].references[0]` |
| - [ ] | `inter-plag-16` | 1 | `song-daka-09` | 夜紛い | `[15].references[1]` |
