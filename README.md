# YORUSHIKA ARCHIVE：时空书信与文学宇宙

以 ヨルシカ《だから僕は音楽を辞めた》《エルマ》为核心的非盈利同人考据 Web 应用：2.5D 瑞典地图上的双视角旅程、书信互文阅读器与意象星图。

## 技术栈

Vite 6 · React 19 · TypeScript · Tailwind CSS 4 · Zustand · MapLibre GL（CartoDB Dark Matter 底图）· d3-force · framer-motion · lucide-react

## 开发

```bash
npm install
npm run dev        # 本地开发
npm run validate   # 数据体检：JSON 语法、ID 断链、双向引用一致性
npm run build      # 体检 + 类型检查 + 生产构建（产物为相对路径，可直接部署 GitHub Pages）
```

## 数据

`src/data/` 下 5 个 JSON 是唯一数据源，类型契约见 `src/types/index.ts`：

| 文件 | 内容 |
|---|---|
| `songs.json` | 双专 28 首曲目，含视角、取景地、意象、B 站/YouTube ID |
| `locations.json` | 瑞典圣地坐标与考据置信度 |
| `letters.json` | 艾米书信 / 艾尔玛日记，`echoLetterIds` 指向另一视角的呼应篇 |
| `intertextuality.json` | 多对多互文条目，`literature` 可为 `null` |
| `motifs.json` | 意象图谱（节点 + 意象↔意象 / 意象↔曲目连线） |

所有核心实体带 `arc` 字段，为扩展至夜鹿全专辑预留。

## 声明

本项目为非盈利粉丝同人考据，与 ヨルシカ / n-buna / suis 及其所属公司无任何关联。歌词片段、曲名等著作权归原权利人所有，仅作评论与研究引用。
