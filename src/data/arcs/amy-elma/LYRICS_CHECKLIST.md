# Part 2 歌词切片核对清单

`intertextuality.json` 中共 24 处歌词切片标记为 `"lyricVerified": false`，界面上显示「待校对」小标。纯音乐占位（`（純音楽：…）`）不在此列。

校准步骤（每一行）：

1. 打开 `src/data/arcs/amy-elma/intertextuality.json`，按「JSON 位置」找到该条引用；
2. 对照官方歌词本修正 `lyricJa`，并同步修正中文译文 `lyricZh`；
3. 删除该条的 `lyricVerified` 字段（或改为 `true`），「待校对」小标随即消失；
4. 如需秒级定位，再填回 `timestampSec`（目前统一为 `null`）。

`npm run validate` 的 Info 区会显示剩余待校对数量。

| 完成 | 互文 id | 引用序号 | 曲目 id | 曲名 | JSON 位置 |
|---|---|---|---|---|---|
| - [ ] | `inter-01` | 0 | `song-daka-02` | 藍二乗 | `[0].references[0]` |
| - [ ] | `inter-01` | 1 | `song-elma-02` | 憂一乗 | `[0].references[1]` |
| - [ ] | `inter-02` | 0 | `song-daka-03` | 八月、某、月明かり | `[1].references[0]` |
| - [ ] | `inter-02` | 1 | `song-elma-03` | 夕凪、某、花惑い | `[1].references[1]` |
| - [ ] | `inter-03` | 0 | `song-daka-04` | 詩書きとコーヒー | `[2].references[0]` |
| - [ ] | `inter-03` | 1 | `song-elma-04` | 雨とカプチーノ | `[2].references[1]` |
| - [ ] | `inter-04` | 0 | `song-daka-06` | 踊ろうぜ | `[3].references[0]` |
| - [ ] | `inter-04` | 1 | `song-elma-06` | 神様のダンス | `[3].references[1]` |
| - [ ] | `inter-05` | 0 | `song-daka-07` | 六月は雨上がりの街を書く | `[4].references[0]` |
| - [ ] | `inter-05` | 1 | `song-elma-07` | 雨晴るる | `[4].references[1]` |
| - [ ] | `inter-06` | 0 | `song-daka-08` | 五月は花緑青の窓辺から | `[5].references[0]` |
| - [ ] | `inter-06` | 1 | `song-elma-08` | 歩く | `[5].references[1]` |
| - [ ] | `inter-07` | 0 | `song-daka-09` | 夜紛い | `[6].references[0]` |
| - [ ] | `inter-07` | 1 | `song-elma-09` | 心に穴が空いた | `[6].references[1]` |
| - [ ] | `inter-08` | 0 | `song-daka-11` | パレード | `[7].references[0]` |
| - [ ] | `inter-08` | 1 | `song-elma-11` | 声 | `[7].references[1]` |
| - [ ] | `inter-09` | 0 | `song-daka-12` | エルマ | `[8].references[0]` |
| - [ ] | `inter-09` | 1 | `song-elma-12` | エイミー | `[8].references[1]` |
| - [ ] | `inter-10` | 0 | `song-daka-14` | だから僕は音楽を辞めた | `[9].references[0]` |
| - [ ] | `inter-10` | 1 | `song-elma-14` | ノーチラス | `[9].references[1]` |
| - [ ] | `inter-11` | 0 | `song-elma-14` | ノーチラス | `[10].references[0]` |
| - [ ] | `inter-12` | 1 | `song-elma-08` | 歩く | `[11].references[1]` |
| - [ ] | `inter-16` | 0 | `song-daka-02` | 藍二乗 | `[15].references[0]` |
| - [ ] | `inter-16` | 1 | `song-daka-03` | 八月、某、月明かり | `[15].references[1]` |
