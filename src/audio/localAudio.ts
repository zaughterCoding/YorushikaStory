// 本地音频引擎：<audio> + Web Audio AnalyserNode。
// 文件通过 File API 读取为 objectURL，只存在于当前页面内存，不上传、不持久化。

class LocalAudioEngine {
  readonly audio = new Audio()
  private ctx: AudioContext | null = null
  private analyser: AnalyserNode | null = null
  private bins: Uint8Array<ArrayBuffer> | null = null

  constructor() {
    this.audio.preload = 'metadata'
  }

  /** AudioContext 必须在用户手势后创建 / 恢复 */
  private ensureGraph() {
    if (this.ctx) return
    this.ctx = new AudioContext()
    const source = this.ctx.createMediaElementSource(this.audio)
    this.analyser = this.ctx.createAnalyser()
    this.analyser.fftSize = 128
    this.analyser.smoothingTimeConstant = 0.82
    this.bins = new Uint8Array(this.analyser.frequencyBinCount)
    source.connect(this.analyser)
    this.analyser.connect(this.ctx.destination)
  }

  load(url: string) {
    if (this.audio.src !== url) this.audio.src = url
  }

  async play() {
    this.ensureGraph()
    await this.ctx!.resume()
    await this.audio.play()
  }

  pause() {
    this.audio.pause()
  }

  stop() {
    this.audio.pause()
    this.audio.removeAttribute('src')
    this.audio.load()
  }

  seek(sec: number) {
    if (Number.isFinite(sec)) this.audio.currentTime = sec
  }

  /** 频谱（0~255），未播放时返回 null */
  frequencies(): Uint8Array | null {
    if (!this.analyser || !this.bins || this.audio.paused) return null
    this.analyser.getByteFrequencyData(this.bins)
    return this.bins
  }
}

export const localAudio = new LocalAudioEngine()

// —— 文件名 → 曲目 自动匹配 ——
const normalize = (s: string) =>
  s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/, '')
    .replace(/[\s/／、，,。.・·\-_—()（）[\]【】「」『』'"!！?？]/g, '')

export function matchSongByFileName<T extends { id: string; titleJa: string; titleZh: string }>(fileName: string, songs: T[]): T | undefined {
  const name = normalize(fileName)
  let hits = songs.filter((s) => {
    const ja = normalize(s.titleJa)
    const zh = normalize(s.titleZh)
    return name === ja || (ja.length > 1 && name.includes(ja)) || (zh.length > 1 && name.includes(zh))
  })
  // 「エルマ」「だから僕は音楽を辞めた」「盗作」「創作」同时是专辑名，文件名里常带专辑名：命中多首时优先其他曲目
  if (hits.length > 1) {
    const rest = hits.filter((s) => !ALBUM_TITLES.has(normalize(s.titleJa)))
    if (rest.length) hits = rest
  }
  // 再取最长标题（更精确）
  return hits.sort((a, b) => b.titleJa.length - a.titleJa.length)[0]
}

const ALBUM_TITLES = new Set(['エルマ', 'だから僕は音楽を辞めた', '盗作', '創作'].map(normalize))
