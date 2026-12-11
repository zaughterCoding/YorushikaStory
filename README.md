# YORUSHIKA ARCHIVE：时空书信与文学宇宙

以 ヨルシカ《だから僕は音楽を辞めた》《エルマ》为核心的非盈利同人考据 Web 应用：在 2.5D 瑞典地图上跟随艾米与艾尔玛的双视角旅程，阅读书信与日记，追溯曲目之间、曲目与文学之间的互文。

## 功能

**故事导览**：首次访问会弹出序章卡片，可一键开启 7 站沉浸式导览——全屏地图随剧情飞往每一处圣地，解说卡片附带「播放这一幕的曲目」与可展开的文学 / 互文彩蛋；顶栏「开启导览」可随时重看。导览脚本见 `src/data/tourStops.ts`（引用同样由 `npm run validate` 检查）。

| 视图 | 内容 |
|---|---|
| 時空の書信 | 2.5D 暗色地图（艾米暖金虚线 / 艾尔玛青色实线路线）、叙事时间轴与镜头 `flyTo` 双向联动；羊皮纸信笺阅读器与呼应篇跳转；多对多互文共鸣卡与文学溯源；d3-force 意象星图与全局高亮 |
| 文学の交点 | 全部互文条目索引，可按类型 / 文学源流 / 意象筛选 |
| 聖地巡礼 | 按区域分组的圣地清单：考据置信度、取景提示、外部地图链接 |
| 考証図鑑 | 双专辑逐轨对照图鉴，可搜索与按意象筛选 |

顶部可在「☀ 夏日白昼」（默认亮色，CartoDB Positron 底图）与「☾ 八月月光」（深色，CartoDB Dark Matter 底图）之间切换，选择会记在本地。

右上角胶囊播放器（手机端为底部迷你播放条）：全站音频统一托管在 **Cloudflare R2**，按 `${VITE_AUDIO_BASE_URL}/${song.id}.m4a` 直链播放，由 Web Audio API 驱动音波动画。播放器是全局单例，在 Home 与各展厅之间切换时不会中断；尚未上传的曲目会提示「音源暂未归档」。

### 音源配置

1. 复制 `.env.example` 为 `.env.local`，把 `VITE_AUDIO_BASE_URL` 改成 R2 桶的公开访问地址（自定义域名或 `r2.dev` 子域名）。
2. R2 桶需配置 CORS：允许站点域名（及本地开发的 `http://localhost:5173`）以 `GET` / `HEAD` 访问，并允许 `Range` 请求头。频谱动画依赖跨域音频，缺少 CORS 时音频会加载失败。
3. GitHub Pages 构建时从仓库变量读取：在 **Settings → Secrets and variables → Actions → Variables** 新建 `VITE_AUDIO_BASE_URL`。

## 技术栈

Vite 6 · React 19 · TypeScript · Tailwind CSS 4 · Zustand · MapLibre GL（CartoDB Dark Matter 底图，免 Key）· d3-force · framer-motion · lucide-react

## 开发

```bash
npm install
npm run dev        # 本地开发
npm run validate   # 数据体检：JSON 语法、ID 断链、双向引用一致性
npm run build      # 体检 + 类型检查 + 生产构建
npm run preview    # 预览生产构建
```

需要 Node.js 20+。

## 部署（GitHub Pages）

仓库已包含 `.github/workflows/deploy.yml`。首次使用：在仓库 **Settings → Pages → Build and deployment → Source** 选择 **GitHub Actions**，之后每次推送到 `main` 都会自动构建并部署。`vite.config.ts` 使用 `base: './'`，部署在任意子路径下都无需修改配置；视图通过 URL hash 切换，可直接分享：`#/` 为 Home 档案总大厅，Part 2 位于 `#/arc/amy-elma/<view>`（如 `#/arc/amy-elma/pilgrimage`）；v1.0 旧链接 `#/letters`、`#/pilgrimage` 等会自动重定向，未知路径回到大厅。篇章注册表见 `src/config/arcs.ts`，篇章数据目录规范见 `src/data/arcs/README.md`。

## 数据

Part 2 的 5 个 JSON 位于 `src/data/arcs/amy-elma/`，是唯一数据源（统一经 `src/data/index.ts` 导出），类型契约见 `src/types/index.ts`：

| 文件 | 内容 |
|---|---|
| `songs.json` | 双专 28 首曲目，含视角、取景地、意象（音频按曲目 `id` 对应 R2 上的 `<id>.m4a`） |
| `locations.json` | 瑞典圣地坐标与考据置信度 |
| `letters.json` | 艾米书信 / 艾尔玛日记，`echoLetterIds` 指向另一视角的呼应篇 |
| `intertextuality.json` | 多对多互文条目，`literature` 可为 `null` |
| `motifs.json` | 意象图谱（节点 + 意象↔意象 / 意象↔曲目连线） |

所有核心实体带 `arc` 字段，为扩展至夜鹿全专辑预留。新增曲目时把音频以 `<id>.m4a` 上传到 R2 即可播放；修改数据后运行 `npm run validate` 检查引用完整性。

### 扩展插槽

`<AmbientBackdrop activeSongId activeMotifIds perspective renderer />` 位于所有面板之下（`fixed inset-0 -z-10`）。v1.0 为氛围光晕渐变；v2.0 可将 `renderer` 切换为 `canvas` / `webgl`，在 `SceneSlot` 中挂载生成式夏日风景，而无需改动其他组件。

## 声明

本项目为非盈利粉丝同人考据，与 ヨルシカ / n-buna / suis 及其所属公司无任何关联。歌词片段、曲名等著作权归原权利人所有，仅作评论与研究引用；地点考据含推测成分，仅供参考。
